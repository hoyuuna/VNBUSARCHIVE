import { createClient } from '@supabase/supabase-js';
function validateOriginAndReferer(request) {
    const referer = request.headers.get('referer') || '';
    const origin = request.headers.get('origin') || '';
    const host = request.headers.get('host') || '';
    const isProduction = host.includes('vnbusarchive.io.vn');
    
    if (!isProduction) return true;
    if (!origin && !referer) return false;
    
    function checkDomain(str) {
        if (!str) return false;
        try {
            const u = new URL(str);
            return u.hostname === 'vnbusarchive.io.vn' || u.hostname.endsWith('.vnbusarchive.io.vn');
        } catch (e) {
            return false;
        }
    }
    return checkDomain(origin) || checkDomain(referer);
}


export async function onRequestPost(context) {
    const { request, env } = context;
    
    if (!env.SUPABASE_URL || !env.SUPABASE_KEY) {
        return new Response(JSON.stringify({ error: 'Server misconfiguration' }), { status: 500 });
    }
    
    try {
        const authHeader = request.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
        }
        
        const token = authHeader.replace(/^Bearer\s+/i, '').trim();
        if (!token || token === 'undefined' || token === 'null') {
            return new Response(JSON.stringify({ error: 'Phiên đăng nhập đã hết hạn, vui lòng tải lại trang hoặc đăng nhập lại.' }), { status: 401 });
        }

        const fallbackBase = 'https://vnbusarchive-middle-api.nghoanganhtuann.workers.dev';
        let activeSupabaseUrl = env.SUPABASE_URL || fallbackBase;
        const makeClients = (baseUrl) => {
            const clientHeaders = {
                Authorization: `Bearer ${token}`,
                Origin: 'https://vnbusarchive.io.vn',
                Referer: 'https://vnbusarchive.io.vn/',
                'x-vnba-source': 'pages-internal'
            };
            const userClient = createClient(baseUrl, env.SUPABASE_KEY, {
                global: { headers: clientHeaders },
                auth: { persistSession: false }
            });
            const adminClient = env.SUPABASE_SERVICE_ROLE_KEY
                ? createClient(baseUrl, env.SUPABASE_SERVICE_ROLE_KEY, { global: { headers: { Origin: 'https://vnbusarchive.io.vn', Referer: 'https://vnbusarchive.io.vn/', 'x-vnba-source': 'pages-internal' } }, auth: { persistSession: false } })
                : userClient;
            return { userClient, adminClient };
        };

        let { userClient: sb, adminClient: sbAdmin } = makeClients(activeSupabaseUrl);
        let { data: { user }, error: userError } = await sb.auth.getUser(token);
        if ((userError || !user) && activeSupabaseUrl !== fallbackBase) {
            const msg = userError?.message || '';
            if (msg.includes("Unexpected token '<'") || !userError?.status || userError.status >= 500 || userError.status === 403) {
                activeSupabaseUrl = fallbackBase;
                ({ userClient: sb, adminClient: sbAdmin } = makeClients(activeSupabaseUrl));
                const retryRes = await sb.auth.getUser(token);
                user = retryRes.data?.user;
                userError = retryRes.error;
            }
        }
        
        if (userError || !user) {
            return new Response(JSON.stringify({ error: 'Invalid token', details: userError ? userError.message : 'User is null' }), { status: 401 });
        }
        
        const { data: profiles } = await sbAdmin.from('profiles').select('role, subroles').eq('id', user.id);
        
        if (!profiles || profiles.length === 0 || !['admin', 'manager'].includes(profiles[0].role)) {
            return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), { status: 403 });
        }
        
        const body = await request.json();
        const { action, photoId, reason, plate, op, type, route, model, location, note, province } = body;
        
        if (!action || !photoId) {
            return new Response(JSON.stringify({ error: 'Missing parameters' }), { status: 400 });
        }
        
        const { data: currentPhotoRes, error: pGetErr } = await sbAdmin.from('photos').select('*').eq('id', photoId).single();
        if (pGetErr || !currentPhotoRes) { return new Response(JSON.stringify({ error: 'Khong tim thay anh', details: pGetErr }), { status: 404 }); }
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
            
            if (updErr) return new Response(JSON.stringify({ error: updErr.message }), { status: 500 });
            
            await sbAdmin.from('admin_logs').insert({
                admin_id: user.id,
                target_user_id: photo.uploader_id,
                action_type: 'recheck_quality',
                details: JSON.stringify({ photoId, note: 'Đá lại duyệt chất lượng' })
            });
            
            return new Response(JSON.stringify({ success: true, message: 'Đã trả về bước Duyệt chất lượng.' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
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
                    const { error: qErr } = await sbAdmin.from('photos').update({ status: 'pending_info', review_progress: 'Passed Quality' }).eq('id', photoId);
                    if (qErr) return new Response(JSON.stringify({ error: `Lỗi cập nhật trạng thái: ${qErr.message}` }), { status: 500 });
                    return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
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
        const isSameRoute = (r1, r2) => (r1 || '').trim().toLowerCase() === (r2 || '').trim().toLowerCase();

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

            // Hệ thống Sandbox đã bị khai tử: ảnh pending/denied đã nằm trên CDN thật.
            // finalUrl lấy trực tiếp từ photo.url (phải là URL https hợp lệ).
            let finalUrl = photo.url;

            if (!finalUrl || (typeof finalUrl === 'string' && (finalUrl.startsWith('sandbox:') || finalUrl.startsWith('data:') || finalUrl === 'SANDBOX_DELETED'))) {
                return new Response(JSON.stringify({ error: "Không thể duyệt: Dữ liệu ảnh không hợp lệ hoặc chưa được tải thành công lên máy chủ CDN thực!" }), { status: 400 });
            }

                        let borrowedRouteToAssign = null;
            if (route) {
                const { data: rtInfo } = await sbAdmin.from('route_info')
                    .select('route_name, metadata')
                    .like('route_name', `${route} - %`);
                if (rtInfo) {
                    for (const rt of rtInfo) {
                        if (rt.metadata && rt.metadata.borrowed_plates && Array.isArray(rt.metadata.borrowed_plates)) {
                            if (rt.metadata.borrowed_plates.some(p => p.toLowerCase() === plate.toLowerCase())) {
                                borrowedRouteToAssign = rt.route_name;
                                break;
                            }
                        }
                    }
                }
            }

            const { error: vError } = await sbAdmin.from('vehicles')
                .upsert({ license_plate: plate, model: model }, { onConflict: 'license_plate' });
            if (vError) throw vError;

            const updatePayload = {
                url: finalUrl,
                license_plate: plate,
                note: note,
                location: location,
                mod_note: null,
                is_documentary: Boolean(photo.is_documentary),
                status: 'approved',
                operator: op,
                type: type,
                route_no: route,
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
                return new Response(JSON.stringify({ error: `Lỗi lưu trạng thái duyệt cuối cùng: ${photoUpdateErr.message}` }), { status: 500 });
            }

            if (!isSpecialRoute(route) && !isStoppedRoute(route)) {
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
                        if (isSameRoute(H_cov.route, route)) {
                            if (op && H_cov.operator !== op) {
                                await sbAdmin.from('vehicle_history').update({ operator: op }).eq('id', H_cov.id);
                            }
                            needInsert = false;
                        } else {
                            await sbAdmin.from('vehicle_history').update({ route: route, operator: op }).eq('id', H_cov.id);
                            needInsert = false;
                        }
                    } else {
                        // hCovDateStr < takenDateString
                        // Trùng khớp với số tuyến của mốc cũ hơn gần nhất
                        if (isSameRoute(H_cov.route, route)) {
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
                        if (isSameRoute(H_oldest.route, route)) {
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
                        license_plate: historyPlate, operator: op, route: route,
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

            // Dọn dẹp biển số cũ nếu đây là thao tác đổi biển số khi duyệt ảnh
            if (photo.license_plate && photo.license_plate !== plate) {
                try {
                    const oldPlate = photo.license_plate;
                    const { data: oldApprovedPhotos } = await sbAdmin.from('photos').select('route_no, operator').eq('license_plate', oldPlate).eq('status', 'approved');
                    // Giữ nguyên lịch sử biển số cũ, không tự ý xóa mốc khi đổi biển
                } catch (cleanOldErr) {
                    console.warn('[WARN] Lỗi dọn dẹp lịch sử biển số cũ khi duyệt:', cleanOldErr);
                }
            }

            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'approve_photo',
                target_id: photoId,
                details: JSON.stringify({ plate, operator: op })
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
                return new Response(JSON.stringify({ error: `Lỗi cập nhật trạng thái ảnh (${updateErr.message})` }), { status: 500 });
            }
            
            if (targetPlate) {
                try {
                    const { data: approvedPhotos } = await sbAdmin.from('photos').select('route_no, operator').eq('license_plate', targetPlate).eq('status', 'approved');
                    // Giữ nguyên lịch sử xe, không tự ý xóa mốc khi từ chối ảnh
                } catch (histErr) {
                    console.warn('[WARN] Lỗi dọn dẹp lịch sử xe sau khi xóa ảnh:', histErr);
                }
            }
            
            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'deny_photo',
                target_id: photoId,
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
                return new Response(JSON.stringify({ error: `Lỗi cập nhật tiến độ ảnh: ${updateErr.message}` }), { status: 500 });
            }
            
            await sbAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: action === 'approve' ? 'vote_approve_photo' : 'vote_deny_photo',
                target_id: photoId,
                details: JSON.stringify(action === 'approve' ? { plate, operator: op } : { reason: reason || 'Từ chối' })
            });
        }

        
            // Reputation Points Logic
            const uploaderId = photo.uploader_id;
            if (uploaderId && (isFinalApprove || isFinalDeny)) {
                const { data: uploader } = await sbAdmin.from('profiles').select('reputation_score').eq('id', uploaderId).single();
                let currentScore = (uploader && uploader.reputation_score !== null) ? uploader.reputation_score : 100;
                let change = 0;
                
                if (isFinalApprove) {
                    if (photo.status === 'denied') {
                        let originalBonus = photo.is_documentary ? 6 : 3;
                        if (body.exif_perfect) originalBonus += 1;
                        let refundedPenalty = 5;
                        try {
                            const { data: prevLog } = await sbAdmin.from('reputation_logs').select('change_amount').eq('photo_id', photoId).lt('change_amount', 0).order('created_at', { ascending: false }).limit(1).maybeSingle();
                            if (prevLog && prevLog.change_amount < 0) {
                                refundedPenalty = Math.abs(prevLog.change_amount);
                            }
                        } catch(e) {}
                        change = refundedPenalty + (originalBonus * 2);
                    } else {
                        change = photo.is_documentary ? 6 : 3;
                        if (body.exif_perfect) change += 1;
                    }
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
                
                let newScore = currentScore + change;
                if (newScore > 220) newScore = 220;
                
                await sbAdmin.from('profiles').update({ reputation_score: newScore }).eq('id', uploaderId);
                await sbAdmin.from('reputation_logs').insert({
                    user_id: uploaderId,
                    photo_id: photoId,
                    change_amount: change,
                    reason: isFinalApprove ? (photo.is_documentary ? 'Ảnh tư liệu duyệt thành công' : 'Ảnh duyệt thành công') : finalDenialReason
                });
            }

            return new Response(JSON.stringify({ success: true, isFinal: isFinalApprove || isFinalDeny }), {
            headers: { 'Content-Type': 'application/json' }
        });
        
    } catch (err) {
        console.error('[ADMIN ACTION ERROR]:', err.message);
        return new Response(JSON.stringify({ error: 'Đã xảy ra lỗi hệ thống khi thực hiện thao tác duyệt ảnh.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
