import { createClient } from '@supabase/supabase-js';
import { reportServerError } from '../../../src/error-tracker.js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    parsePositiveSafeInt,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

const ALLOWED_ACTIONS = new Set(['approve', 'deny', 'recheck_quality']);

async function getActiveRepMultiplier(sbAdmin) {
    try {
        const { data: multRow } = await sbAdmin
            .from('system_settings')
            .select('is_active, reason')
            .eq('id', 'reputation_multiplier')
            .maybeSingle();
        if (multRow && multRow.is_active) {
            const parsedMult = parseFloat(multRow.reason);
            if (Number.isFinite(parsedMult) && parsedMult > 1 && parsedMult <= 10) {
                return parsedMult;
            }
        }
    } catch {}
    return 1;
}

async function awardReviewerReputation(sbAdmin, reviewerId, uploaderId, photoId, basePoints, baseReason, repMultiplier) {
    // Anti-farming: never award reviewer points for self-review
    if (!reviewerId || reviewerId === uploaderId) return;
    try {
        const { data: revProf } = await sbAdmin
            .from('profiles')
            .select('reputation_score')
            .eq('id', reviewerId)
            .maybeSingle();
        const curScore = (revProf && revProf.reputation_score !== null && revProf.reputation_score !== undefined)
            ? Number(revProf.reputation_score)
            : 100;
        const mult = repMultiplier || await getActiveRepMultiplier(sbAdmin);
        const pts = Number.isFinite(Number(basePoints)) && Number(basePoints) > 0 ? Number(basePoints) : 3;
        const bonus = Math.max(1, Math.round(pts * mult));
        const nextScore = Math.min(500, curScore + bonus);
        const suffix = mult > 1 ? ` (Gấp ${mult} điểm)` : '';
        await sbAdmin.from('profiles').update({ reputation_score: nextScore }).eq('id', reviewerId);
        await sbAdmin.from('reputation_logs').insert({
            user_id: reviewerId,
            photo_id: photoId,
            change_amount: bonus,
            reason: baseReason + suffix
        });
    } catch (e) {
        console.error('[Reviewer Reputation Error]:', e?.message || e);
    }
}

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ error: 'Forbidden' }, 403);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return jsonRes({ error: 'Server misconfiguration' }, 500);
    }

    try {
        const token = getBearerToken(request);
        if (!token) {
            return jsonRes({ error: 'Phiên đăng nhập đã hết hạn, vui lòng tải lại trang hoặc đăng nhập lại.' }, 401);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: userError } = await sbAdmin.auth.getUser(token);
        if (userError || !user) {
            return jsonRes({ error: 'Phiên đăng nhập không hợp lệ.' }, 401);
        }

        const { data: profiles } = await sbAdmin.from('profiles').select('role, subroles, ban_status').eq('id', user.id);

        if (!profiles || profiles.length === 0 || isBannedProfile(profiles[0]) || !['admin', 'manager'].includes(profiles[0].role)) {
            return jsonRes({ error: 'Forbidden: Admin access required' }, 403);
        }

        // Mandatory 2FA enforcement for Admin & Manager accounts
        const { data: tfaRow } = await sbAdmin
            .from('user_2fa')
            .select('enabled')
            .eq('user_id', user.id)
            .maybeSingle();
        if (!tfaRow || !tfaRow.enabled) {
            return jsonRes({ error: 'Tài khoản Kiểm duyệt viên / Quản lý bắt buộc bật xác thực 2 bước (2FA) trong Cài đặt > Bảo mật.' }, 403);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return jsonRes({ error: 'Invalid JSON body' }, 400);
        }
        const { action, reason, plate, op, type, route, model, location, note } = body;
        const photoId = parsePositiveSafeInt(body.photoId);

        if (!ALLOWED_ACTIONS.has(action) || !photoId) {
            return jsonRes({ error: 'Tham số không hợp lệ.' }, 400);
        }

        const { data: currentPhotoRes, error: pGetErr } = await sbAdmin.from('photos').select('*').eq('id', photoId).maybeSingle();
        if (pGetErr || !currentPhotoRes) {
            return jsonRes({ error: 'Không tìm thấy ảnh.' }, 404);
        }
        const photo = currentPhotoRes;

        let isFinalApprove = false;
        let isFinalDeny = false;
        let newProgress = photo.review_progress || '0/2';
        let newReviewerCount = photo.reviewer_count || 0;
        let needsThird = photo.needs_third || false;
        let finalDenialReason = reason || 'Từ chối ảnh';

        const userRole = profiles[0].role;
        const subroles = profiles[0].subroles || [];
        const isManager = userRole === 'manager';
        const hasQualityAud = isManager || subroles.includes('quality_aud');

        if (photo.uploader_id === user.id && !isManager) {
            return new Response(JSON.stringify({ error: 'Quyền bị từ chối: Bạn không được tự duyệt hoặc từ chối ảnh của chính mình.' }), { status: 403 });
        }

        if (photo.status === 'pending_quality' && !hasQualityAud) {
            return new Response(JSON.stringify({ error: 'Quyền bị từ chối: Cần role quality_aud để duyệt chất lượng.' }), { status: 403 });
        }

        if (action === 'recheck_quality') {
            if (photo.status !== 'pending_info' && photo.status !== 'pending') {
                return new Response(JSON.stringify({ error: 'Chỉ có thể yêu cầu kiểm tra lại chất lượng khi ảnh đang ở bước Duyệt thông tin.' }), { status: 400 });
            }
            await sbAdmin.from('photo_reviews').delete().eq('photo_id', photoId);
            const { error: updErr } = await sbAdmin.from('photos').update({
                status: 'pending_quality',
                review_progress: null,
                reviewer_count: 0
            }).eq('id', photoId);
            
            if (updErr) return jsonRes({ error: 'Lỗi cập nhật trạng thái ảnh.' }, 500);

            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'recheck_quality',
                target_id: String(photoId),
                details: JSON.stringify({ photoId, target_user_id: photo.uploader_id, note: 'Đá lại duyệt chất lượng' })
            });

            return jsonRes({ success: true, message: 'Đã trả về bước Duyệt chất lượng.' }, 200);
        }

        if (photo.status === 'approved' || photo.status === 'denied') {
            if (!isManager) {
                return new Response(JSON.stringify({ error: 'Quyền bị từ chối: Chỉ Manager mới có quyền ghi đè (duyệt lại/từ chối lại) ảnh đã có kết quả.' }), { status: 403 });
            }
            if (action === 'approve') isFinalApprove = true;
            if (action === 'deny') {
                isFinalDeny = true;
                finalDenialReason = reason || 'Admin/Manager ghi đè: Từ chối ảnh';
            }
            await sbAdmin.from('photo_reviews').upsert({
                photo_id: photoId, admin_id: user.id, action: action, reason: reason || null
            }, { onConflict: 'photo_id,admin_id' });
        } else {
            // New logic: single approval per phase
            await sbAdmin.from('photo_reviews').upsert({
                photo_id: photoId, admin_id: user.id, action: action, reason: reason || null
            }, { onConflict: 'photo_id,admin_id' });

            if (photo.status === 'pending_quality') {
                if (action === 'approve') {
                    // Chuyển sang duyệt thông tin
                    const { error: qErr } = await sbAdmin.from('photos').update({ status: 'pending_info', review_progress: 'Passed Quality' }).eq('id', photoId).eq('status', 'pending_quality');
                    if (qErr) return jsonRes({ error: 'Lỗi cập nhật trạng thái ảnh.' }, 500);
                    await sbAdmin.from('admin_audit_logs').insert({
                        admin_id: user.id,
                        action_type: 'pass_quality',
                        target_id: String(photoId),
                        details: JSON.stringify({ plate: photo.license_plate })
                    });
                    const qualityBasePts = photo.is_documentary ? 6 : 3;
                    await awardReviewerReputation(sbAdmin, user.id, photo.uploader_id, photoId, qualityBasePts, 'Duyệt chất lượng ảnh');
                    return jsonRes({ success: true }, 200);
                } else if (action === 'deny') {
                    isFinalDeny = true;
                }
            } else if (photo.status === 'pending_info' || photo.status === 'pending') {
                if (action === 'approve') {
                    isFinalApprove = true;
                } else if (action === 'deny') {
                    isFinalDeny = true;
                }
            }
        }

        const normalizeText = (str) => {
            if (!str) return '';
            return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').trim();
        };
        const isStoppedRoute = (r) => {
            if (!r) return false;
            const s = normalizeText(r);
            const stoppedKeywords = [
                'dung hoat dong', 'ngung hoat dong', 'thanh ly', 'thu hoi',
                'tam dung', 'nghi chay', 'khong con hoat dong', 'da thanh ly',
                'da ban', 'xoa so', 'luu kho', 'nam bai', 'dap chieu'
            ];
            return stoppedKeywords.some(kw => s.includes(kw));
        };
        const isSpecialRoute = (r) => {
            if (!r) return false;
            const s = normalizeText(r);
            const specialList = [
                'ngoai gio hoat dong', 'chua hoat dong', 'xe hop dong / dua don',
                'hop dong / dua don', 'xe hop dong', 'hop dong', 'dua don',
                'du phong', 'chua ro'
            ];
            return specialList.some(item => s === item || s.includes(item));
        };
        const isProtectedMilestone = (h) => {
            if (!h) return false;
            if (isStoppedRoute(h.route) || isStoppedRoute(h.operator) || isStoppedRoute(h.note)) return true;
            if (isSpecialRoute(h.route)) return true;
            return false;
        };
        const isSameRoute = (r1, r2) => {
            const s1 = String(r1 || '').trim().toLowerCase();
            const s2 = String(r2 || '').trim().toLowerCase();
            if (!s1 || !s2) return s1 === s2;
            if (s1 === s2) return true;
            const p1 = s1.includes(' - ') ? s1.split(' - ').slice(1).join(' - ').trim() : '';
            const p2 = s2.includes(' - ') ? s2.split(' - ').slice(1).join(' - ').trim() : '';
            if (p1 && p2 && p1 !== p2) return false;
            return s1.split(' - ')[0].trim() === s2.split(' - ')[0].trim();
        };

        if (isFinalApprove) {
            const isInterior = (location || '').trim() === 'Chụp trong xe';
            const targetPlate = (plate || photo.license_plate || '').replace(/[^A-Z0-9-]/gi, '').toUpperCase();
            if (isInterior && targetPlate && !photo.is_documentary) {
                const { data: vehicleApprovedPhotos } = await sbAdmin
                    .from('photos')
                    .select('id, location')
                    .eq('license_plate', targetPlate)
                    .eq('status', 'approved');
                
                const otherApproved = (vehicleApprovedPhotos || []).filter(p => p.id !== photoId);
                const otherInteriorCount = otherApproved.filter(p => (p.location || '').trim() === 'Chụp trong xe').length;
                const totalAfterApprove = otherApproved.length + 1;
                const interiorAfterApprove = otherInteriorCount + 1;
                const maxAllowed = Math.floor(totalAfterApprove / 10);

                if (totalAfterApprove < 10 || interiorAfterApprove > maxAllowed) {
                    return new Response(JSON.stringify({
                        error: `Không thể duyệt ảnh nội thất: Xe ${targetPlate} hiện chỉ có ${otherApproved.length} ảnh đã duyệt (${otherInteriorCount} ảnh nội thất). Ảnh nội thất chỉ được chiếm tối đa 10% tổng số ảnh của xe (cần tối thiểu 10 ảnh đã duyệt cho ảnh nội thất đầu tiên, 20 ảnh cho ảnh thứ 2).`
                    }), { status: 400 });
                }
            }

            if (plate && plate.includes('-') && model) {
                const parts = plate.split('-');
                if (parts.length >= 2 && !isNaN(parts[1])) {
                    const basePlate = parts[0];
                    const { data: relatedVehicles } = await sbAdmin.from('vehicles').select('license_plate, model').ilike('license_plate', `${basePlate}%`);
                    if (relatedVehicles && relatedVehicles.length > 0) {
                        const currentModelLower = model.trim().toLowerCase();
                        const duplicateVehicle = relatedVehicles.find(v => {
                            if (!v.model || v.license_plate === plate) return false;
                            if (v.license_plate !== basePlate) {
                                const pts = v.license_plate.split('-');
                                if (pts.length !== 2 || pts[0] !== basePlate || isNaN(pts[1])) return false;
                            }
                            const mLower = v.model.trim().toLowerCase();
                            return mLower === currentModelLower || mLower.includes(currentModelLower) || currentModelLower.includes(mLower);
                        });
                        if (duplicateVehicle) {
                            return new Response(JSON.stringify({ error: "Xe định danh phụ không được trùng dòng xe với xe khác cùng biển kiểm soát." }), { status: 400 });
                        }
                    }
                }
            }

            // Hệ thống Sandbox đã bị khai tử: finalUrl phải là URL https:// hợp lệ (không chấp nhận http/javascript/sandbox/data)
            const finalUrl = typeof photo.url === 'string' ? photo.url.trim() : '';
            let validHttpsUrl = false;
            try {
                const parsedImg = new URL(finalUrl);
                validHttpsUrl = parsedImg.protocol === 'https:';
            } catch {}

            if (!validHttpsUrl || finalUrl.startsWith('sandbox:') || finalUrl.startsWith('data:') || finalUrl === 'SANDBOX_DELETED') {
                return jsonRes({ error: 'Không thể duyệt: URL ảnh không hợp lệ (bắt buộc https://).' }, 400);
            }

            const effectivePlate = String(plate || photo.license_plate || '').trim();
            if (!effectivePlate) {
                return jsonRes({ error: 'Thiếu biển kiểm soát hợp lệ.' }, 400);
            }
            const parsedTaken = photo.taken_at ? new Date(photo.taken_at) : new Date();
            if (Number.isNaN(parsedTaken.getTime())) {
                return jsonRes({ error: 'Ngày chụp ảnh không hợp lệ.' }, 400);
            }

            const isCoachType = type === 'coach';
            const rawRouteStr = String(route || '').trim();
            const cleanRouteNo = (!isCoachType && rawRouteStr.includes(' - ')) ? rawRouteStr.split(' - ')[0].trim() : rawRouteStr;

            let borrowedRouteToAssign = null;
            if (!isCoachType && cleanRouteNo) {
                const safeRoutePrefix = String(cleanRouteNo).replace(/[\\%_]/g, '\\$&');
                const { data: rtInfo } = await sbAdmin.from('route_info')
                    .select('route_name, metadata')
                    .like('route_name', `${safeRoutePrefix} - %`);
                if (rtInfo) {
                    for (const rt of rtInfo) {
                        if (rt.metadata && Array.isArray(rt.metadata.borrowed_plates)) {
                            if (rt.metadata.borrowed_plates.some(p => typeof p === 'string' && p.toLowerCase() === effectivePlate.toLowerCase())) {
                                borrowedRouteToAssign = rt.route_name;
                                break;
                            }
                        }
                    }
                }
            }

            const vehicleUpsertPayload = { license_plate: effectivePlate };
            if (model !== undefined && model !== null && String(model).trim() !== '') {
                vehicleUpsertPayload.model = String(model).trim();
            }
            const { error: vError } = await sbAdmin.from('vehicles')
                .upsert(vehicleUpsertPayload, { onConflict: 'license_plate' });
            if (vError) {
                const vMsg = String(vError.message || '');
                if (vMsg.includes('1015') || vMsg.toLowerCase().includes('rate limit')) {
                    return jsonRes({ error: 'Hệ thống đang xử lý quá nhanh, vui lòng đợi vài giây rồi thử lại.' }, 429);
                }
                throw new Error(`Vehicle upsert failed (${vError.code || 'DB'}): ${vMsg || JSON.stringify(vError)}`);
            }

            const updatePayload = {
                url: finalUrl,
                license_plate: effectivePlate,
                note: note !== undefined ? note : photo.note,
                location: location !== undefined ? location : photo.location,
                mod_note: null,
                is_documentary: Boolean(photo.is_documentary),
                status: 'approved',
                operator: op !== undefined ? op : photo.operator,
                type: type !== undefined ? type : photo.type,
                route_no: cleanRouteNo,
                review_progress: newProgress,
                reviewer_count: newReviewerCount,
                needs_third: needsThird,
                audit_date: new Date().toISOString()
            };
            if (borrowedRouteToAssign) {
                updatePayload.borrowed_route = borrowedRouteToAssign;
            }
            
            const { error: photoUpdateErr } = await sbAdmin.from('photos').update(updatePayload).eq('id', photoId);
            
            if (photoUpdateErr) {
                console.error('[ADMIN ACTION] photo update failed:', photoUpdateErr.message);
                return jsonRes({ error: 'Lỗi lưu trạng thái duyệt cuối cùng.' }, 500);
            }

            const historyRouteVal = borrowedRouteToAssign || cleanRouteNo;
            if (!isSpecialRoute(cleanRouteNo) && !isStoppedRoute(cleanRouteNo)) {
                // Xác định hồ sơ chính nếu biển số này đã được gộp vào xe khác ([MERGED_INTO:...] hoặc vehicle_history.plate)
                let historyPlate = plate;
                const { data: vehMeta } = await sbAdmin.from('vehicles').select('merged_into').eq('license_plate', plate).maybeSingle();
                if (vehMeta && vehMeta.merged_into && vehMeta.merged_into !== plate) {
                    historyPlate = vehMeta.merged_into;
                } else {
                    const { data: linkedHist } = await sbAdmin.from('vehicle_history')
                        .select('license_plate')
                        .eq('plate', plate)
                        .neq('license_plate', plate)
                        .limit(1)
                        .maybeSingle();
                    if (linkedHist && linkedHist.license_plate) {
                        historyPlate = linkedHist.license_plate;
                        await sbAdmin.from('vehicles')
                            .update({ merged_into: historyPlate })
                            .eq('license_plate', plate);
                    }
                }

                // Lấy lịch sử theo thứ tự TĂNG DẦN (cũ nhất -> mới nhất)
                let { data: currentHistory } = await sbAdmin.from('vehicle_history')
                    .select('*').eq('license_plate', historyPlate).order('effective_date', { ascending: true });

                currentHistory = currentHistory || [];

                const takenDateObj = photo.taken_at ? new Date(photo.taken_at) : new Date();
                const takenDateString = takenDateObj.toISOString().split('T')[0];

                // Nếu ảnh mới là tuyến hoạt động (không phải dừng hoạt động), tự động xóa các mốc dừng hoạt động trước ngày chụp nếu có ngày rõ ràng
                if (!isStoppedRoute(route)) {
                    for (let i = currentHistory.length - 1; i >= 0; i--) {
                        const hItem = currentHistory[i];
                        if (isStoppedRoute(hItem.route) || isStoppedRoute(hItem.operator) || isStoppedRoute(hItem.note)) {
                            const hItemDateStr = hItem.effective_date ? String(hItem.effective_date).split('T')[0] : '';
                            if (hItemDateStr && takenDateString > hItemDateStr) {
                                await sbAdmin.from('vehicle_history').delete().eq('id', hItem.id);
                                currentHistory.splice(i, 1);
                            }
                        }
                    }
                }

                // 1. Tìm khoảng thời gian (stint) chứa takenDateObj
                // H_cov là mốc lịch sử gần nhất ở quá khứ so với ảnh
                let H_cov = null;
                for (let i = currentHistory.length - 1; i >= 0; i--) {
                    const hDate = currentHistory[i].effective_date ? new Date(currentHistory[i].effective_date) : new Date();
                    if (hDate <= takenDateObj) {
                        H_cov = currentHistory[i];
                        break;
                    }
                }

                let needInsert = false;

                if (H_cov) {
                    const hCovDateStr = H_cov.effective_date ? new Date(H_cov.effective_date).toISOString().split('T')[0] : '';
                    if (hCovDateStr === takenDateString) {
                        if (isSameRoute(H_cov.route, historyRouteVal)) {
                            if (op && H_cov.operator !== op) {
                                await sbAdmin.from('vehicle_history').update({ operator: op }).eq('id', H_cov.id);
                            }
                            needInsert = false;
                        } else {
                            await sbAdmin.from('vehicle_history').update({ route: historyRouteVal, operator: op }).eq('id', H_cov.id);
                            needInsert = false;
                        }
                    } else {
                        // hCovDateStr < takenDateString
                        // Trùng khớp với số tuyến của mốc cũ hơn gần nhất
                        if (isSameRoute(H_cov.route, historyRouteVal)) {
                            // Gộp vào số tuyến giống y hệt đó cũ hơn -> KHÔNG tạo mới
                            needInsert = false;
                        } else {
                            // Tuyến khác số tuyến bên cạnh trong lịch sử -> Tạo mới
                            needInsert = true;
                        }
                    }
                } else {
                    // takenDateObj cũ hơn TẤT CẢ các mốc lịch sử đang có
                    if (currentHistory.length > 0) {
                        const H_oldest = currentHistory[0];
                        if (isSameRoute(H_oldest.route, historyRouteVal)) {
                            // Mở rộng mốc cũ nhất về quá khứ (vì cùng tuyến)
                            await sbAdmin.from('vehicle_history').update({
                                effective_date: takenDateString,
                                operator: op || H_oldest.operator
                            }).eq('id', H_oldest.id);
                            needInsert = false;
                        } else {
                            needInsert = true;
                        }
                    } else {
                        // Lịch sử hoàn toàn trống
                        needInsert = true;
                    }
                }

                if (needInsert) {
                    const { count } = await sbAdmin.from('vehicle_history').select('*', { count: 'exact', head: true }).eq('license_plate', historyPlate);
                    const insertHist = {
                        license_plate: historyPlate, operator: op, route: historyRouteVal,
                        display_order: count || 0,
                        effective_date: takenDateString
                    };
                    if (historyPlate !== plate) {
                        insertHist.plate = plate;
                    }
                    await sbAdmin.from('vehicle_history').insert(insertHist);
                }

                // 2. Chống Race-Condition & Tự động gộp dữ liệu trùng lặp liền kề
                let { data: freshHistory } = await sbAdmin.from('vehicle_history')
                    .select('*').eq('license_plate', historyPlate).order('effective_date', { ascending: true });
                
                freshHistory = freshHistory || [];
                for (let i = 1; i < freshHistory.length; i++) {
                    const prev = freshHistory[i - 1];
                    const curr = freshHistory[i];
                    // Nếu 2 mốc lịch sử liên tiếp giống hệt nhau về số tuyến
                    if (isSameRoute(curr.route, prev.route)) {
                        if (isProtectedMilestone(curr) || isProtectedMilestone(prev)) {
                            if ((curr.note || '') !== (prev.note || '')) continue;
                        }
                        // Giữ lại mốc cũ hơn (prev), xóa mốc mới hơn (curr)
                        await sbAdmin.from('vehicle_history').delete().eq('id', curr.id);
                        freshHistory.splice(i, 1);
                        i--; // Lùi index vì mảng đã bị rút ngắn
                    }
                }
            }

            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'approve_photo',
                target_id: String(photoId),
                details: JSON.stringify({ plate: effectivePlate, operator: op })
            });

        } else if (isFinalDeny) {
            const targetPlate = plate || photo.license_plate;

            // Hệ thống Sandbox đã khai tử: ảnh denied GIỮ NGUYÊN trên CDN (url https thật),
            // chỉ chuyển status sang 'denied' để ẩn khỏi feed chính. Ảnh vẫn hiển thị với chủ nhân.
            const { error: updateErr } = await sbAdmin.from('photos').update({
                status: 'denied',
                denial_reason: finalDenialReason,
                mod_note: null,
                is_documentary: false,
                review_progress: newProgress,
                reviewer_count: newReviewerCount,
                needs_third: needsThird,
                audit_date: new Date().toISOString()
            }).eq('id', photoId);
            if (updateErr) {
                console.error('[ADMIN ACTION] deny update failed:', updateErr.message);
                return jsonRes({ error: 'Lỗi cập nhật trạng thái ảnh.' }, 500);
            }

            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'deny_photo',
                target_id: String(photoId),
                details: JSON.stringify({ plate: targetPlate, reason: finalDenialReason })
            });
        } else {
            // Chỉ cập nhật tiến độ (VD: 1/2)
            const updatePayload = {
                review_progress: newProgress,
                reviewer_count: newReviewerCount,
                needs_third: needsThird
            };
            if (action === 'approve') {
                updatePayload.license_plate = plate;
                updatePayload.note = note;
                updatePayload.location = location;
                updatePayload.operator = op;
                updatePayload.type = type;
                updatePayload.route_no = (route && route.includes(' - ')) ? route.split(' - ')[0].trim() : route;
                updatePayload.borrowed_route = (route && route.includes(' - ')) ? route : null;
                
                if (plate && model) {
                    await sbAdmin.from('vehicles').upsert({ license_plate: plate, model: model }, { onConflict: 'license_plate' });
                }
            }
            const { error: updateErr } = await sbAdmin.from('photos').update(updatePayload).eq('id', photoId);
            if (updateErr) {
                console.error('[ADMIN ACTION] progress update failed:', updateErr.message);
                return jsonRes({ error: 'Lỗi cập nhật tiến độ ảnh.' }, 500);
            }
            
            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: action === 'approve' ? 'vote_approve_photo' : 'vote_deny_photo',
                target_id: photoId,
                details: JSON.stringify(action === 'approve' ? { plate, operator: op } : { reason: reason || 'Từ chối' })
            });
        }

        
            // Reputation Points Logic (only fire on actual status transition to prevent repeated-click farming)
            const uploaderId = photo.uploader_id;
            const statusActuallyChanged = (isFinalApprove && photo.status !== 'approved') || (isFinalDeny && photo.status !== 'denied');
            const wasPendingPhoto = ['pending_quality', 'pending_info', 'pending'].includes(photo.status);
            let sharedRepMultiplier = null;

            if (uploaderId && statusActuallyChanged) {
                const { data: uploader } = await sbAdmin.from('profiles').select('reputation_score').eq('id', uploaderId).single();
                let currentScore = (uploader && uploader.reputation_score !== null) ? uploader.reputation_score : 100;
                let change = 0;

                if (isFinalApprove) {
                    const baseBonus = photo.is_documentary ? 6 : 3;
                    const exifBonus = (body.exif_perfect && !photo.suspected_exif_fraud && photo.camera_model) ? 1 : 0;
                    const repMultiplier = await getActiveRepMultiplier(sbAdmin);
                    sharedRepMultiplier = repMultiplier;
                    const earnedBonus = Math.round((baseBonus + exifBonus) * repMultiplier);
                    if (photo.status === 'denied') {
                        // Refund last penalty + grant single normal bonus (prevents alternating deny/approve 2x farming)
                        let refundedPenalty = 0;
                        try {
                            const { data: prevLog } = await sbAdmin.from('reputation_logs').select('change_amount').eq('photo_id', photoId).lt('change_amount', 0).order('created_at', { ascending: false }).limit(1).maybeSingle();
                            if (prevLog && prevLog.change_amount < 0) refundedPenalty = Math.abs(prevLog.change_amount);
                        } catch {}
                        change = refundedPenalty + earnedBonus;
                    } else {
                        change = earnedBonus;
                    }
                    var multSuffix = repMultiplier > 1 ? ` (Gấp ${repMultiplier} điểm)` : '';
                } else if (isFinalDeny) {
                    let penalty = 0;
                    let isDocAbuse = false;
                    if (finalDenialReason && finalDenialReason.includes('tư liệu')) {
                        penalty += 50;
                        isDocAbuse = true;
                    }
                    const codes = finalDenialReason ? (finalDenialReason.match(/B\d\.\d|C\d/g) || []) : [];
                    for (const code of codes) {
                        if (['B1.4', 'B2.3', 'C1', 'C2', 'C3'].includes(code)) penalty += 3;
                        else if (['B2.1', 'B3.1', 'B4.3', 'B2.2', 'B2.4', 'B2.5', 'B3.4', 'B3.5', 'B4.2', 'B4.4'].includes(code)) penalty += 5;
                        else if (['B1.2', 'B3.2', 'B1.3', 'B1.1', 'B4.1', 'B5.3'].includes(code)) penalty += 10;
                        else if (['B5.1', 'B5.2', 'B5.4'].includes(code)) penalty += 15;
                    }
                    if (penalty === 0 && codes.length === 0) penalty = 5;
                    if (!isDocAbuse && penalty > 15) penalty = 15;
                    if (isDocAbuse && penalty > 50) penalty = 50;
                    change = -penalty;
                }

                const newScore = Math.min(500, currentScore + change);
                await sbAdmin.from('profiles').update({ reputation_score: newScore }).eq('id', uploaderId);
                await sbAdmin.from('reputation_logs').insert({
                    user_id: uploaderId,
                    photo_id: photoId,
                    change_amount: change,
                    reason: isFinalApprove ? ((photo.is_documentary ? 'Ảnh tư liệu duyệt thành công' : 'Ảnh duyệt thành công') + (multSuffix || '')) : finalDenialReason
                });
            }

            // Cộng điểm uy tín cho Admin/Manager tương đương số điểm người dùng nhận được (không áp dụng cho ghi đè hoặc tự duyệt ảnh của mình)
            if (wasPendingPhoto && statusActuallyChanged) {
                const basePts = photo.is_documentary ? 6 : 3;
                const exifPts = (isFinalApprove && body.exif_perfect && !photo.suspected_exif_fraud && photo.camera_model) ? 1 : 0;
                const reviewReason = isFinalApprove ? 'Duyệt ảnh thành công' : 'Kiểm duyệt từ chối ảnh';
                await awardReviewerReputation(sbAdmin, user.id, uploaderId, photoId, basePts + exifPts, reviewReason, sharedRepMultiplier);
            }

            return new Response(JSON.stringify({ success: true, isFinal: isFinalApprove || isFinalDeny }), {
            headers: { 'Content-Type': 'application/json' }
        });
        
    } catch (err) {
        console.error('[ADMIN ACTION ERROR]:', err.message);
        if (context.waitUntil) context.waitUntil(reportServerError(env, request, err, { route: 'POST /api/admin/action' }));
        return new Response(JSON.stringify({ error: 'Đã xảy ra lỗi hệ thống khi thực hiện thao tác duyệt ảnh.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
