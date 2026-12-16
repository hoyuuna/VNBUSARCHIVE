Object.assign(window.app, {
    photo: {
                downloadImage: async (e) => {
                    if (!app.currentPhoto) return;
                    const btn = e.currentTarget;
                    
                    const profile = app.currentPhoto.profiles || {};
                    const prefs = profile.preferences || {};
                    const hasContact = !!prefs.contact_email;
                    
                    let banInfo = null;
                    if (profile.ban_status) {
                        try { banInfo = typeof profile.ban_status === 'string' ? JSON.parse(profile.ban_status) : profile.ban_status; } catch(e){}
                    }
                    const isBanned = banInfo && (banInfo.banned === true || banInfo.banned === 'true');
                    
                    const downloadLogic = async () => {
                        const origHtml = btn.innerHTML;
                        btn.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...';
                        try {
                            const plateName = app.utils.displayPlate(app.currentPhoto.license_plate) || 'VNBUSARCHIVE';
                            let proxyUrl = app.utils.getProxiedUrl(app.currentPhoto.url, `${plateName}.jpg`);
                            const response = await fetch(proxyUrl);
                            const blob = await response.blob();
                            const img = new Image();
                            const objectUrl = window.URL.createObjectURL(blob);
                            await new Promise((resolve, reject) => {
                                img.onload = resolve;
                                img.onerror = reject;
                                img.src = objectUrl;
                            });
                            const canvas = document.createElement('canvas');
                            canvas.width = img.width;
                            canvas.height = img.height;
                            const ctx = canvas.getContext('2d');
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0);
                            canvas.toBlob((jpgBlob) => {
                                const blobUrl = window.URL.createObjectURL(jpgBlob);
                                const a = document.createElement('a');
                                a.href = blobUrl;
                                a.download = plateName + '.jpg';
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                window.URL.revokeObjectURL(blobUrl);
                                window.URL.revokeObjectURL(objectUrl);
                            }, 'image/jpeg', 0.95);
                        } catch (err) {
                            app.ui.showAlert('Lỗi: Không thể tải hình ảnh từ máy chủ!');
                        } finally {
                            btn.innerHTML = origHtml;
                        }
                    };

                    let termsHtml = '';
                    if (isBanned) {
                        termsHtml = `
                            <div class="text-left text-sm text-foreground space-y-2">
                                <p>Do tác giả đã bị cấm khỏi hệ thống, bạn tuyệt đối không được phép tải về để chia sẻ công khai, đăng lại lên mạng xã hội hoặc sử dụng cho bất kỳ mục đích nào khác. Mọi hành vi sử dụng trái phép đều có thể bị khiếu nại bản quyền hoặc xử lý theo quy định.</p>
                                <p>Hình ảnh và dữ liệu này chỉ được phép sử dụng cho mục đích tra cứu, học tập và nghiên cứu cá nhân. Nghiêm cấm cào dữ liệu tự động, thương mại hóa, hoặc cắt ghép chỉnh sửa phục vụ mục đích bôi nhọ, xuyên tạc.</p>
                                <p>Toàn bộ tư liệu chỉ mang tính chất tham khảo, không có giá trị làm bằng chứng pháp lý để xử lý vi phạm.</p>
                            </div>
                        `;
                    } else if (hasContact) {
                        termsHtml = `
                            <div class="text-left text-sm text-foreground space-y-2">
                                <p>Bạn bắt buộc phải chủ động <a href="/user/${profile.id}" onclick="event.preventDefault(); app.ui.closeAlert(false); app.utils.navigate('/user/${profile.id}')" class="font-bold underline hover:text-foreground">liên hệ</a> và nhận được sự đồng ý bằng văn bản từ tác giả gốc trước khi tái sử dụng ảnh cho bất kỳ mục đích nào. Nếu sử dụng trái phép khi chưa có sự cho phép, tác giả có toàn quyền gửi yêu cầu gỡ bỏ vi phạm bản quyền hoặc thực hiện các biện pháp khiếu nại pháp lý liên quan.</p>
                                <p>Khi sử dụng lại ảnh từ hệ thống, bạn phải trích dẫn nguồn đầy đủ và rõ ràng. Tuyệt đối không được xóa, che mờ hoặc chỉnh sửa dấu bản quyền gắn trên ảnh.</p>
                                <p>Dữ liệu và hình ảnh được cung cấp cho mục đích tra cứu, học tập, nghiên cứu cá nhân. Nghiêm cấm mọi hành vi cào dữ liệu tự động quy mô lớn để kinh doanh hoặc thương mại hóa trái phép.</p>
                                <p>Nghiêm cấm cắt ghép, chỉnh sửa ảnh để lồng ghép vào các nội dung sai sự thật, tin đồn thất thiệt, bôi nhọ hoặc gây ảnh hưởng đến danh dự của nhân viên vận tải.</p>
                                <p>Bạn chỉ được cấp quyền sử dụng lại theo quy định cộng đồng. Tác giả gốc hoặc VNBUSARCHIVE có toàn quyền khiếu nại bản quyền và yêu cầu gỡ bỏ nếu bạn sử dụng ảnh sai mục đích hoặc vi phạm các điều khoản.</p>
                                <p>Toàn bộ hình ảnh tải về chỉ mang tính chất tham khảo, không được sử dụng làm bằng chứng pháp lý để xử lý vi phạm.</p>
                            </div>
                        `;
                    } else {
                        termsHtml = `
                            <div class="text-left text-sm text-foreground space-y-2">
                                <p>Do tác giả không cung cấp thông tin liên hệ công khai, bạn tuyệt đối <strong>không được phép</strong> tải về để chia sẻ công khai, đăng lại lên mạng xã hội hoặc sử dụng cho bất kỳ mục đích nào khác khi chưa có văn bản đồng ý từ tác giả gốc. Mọi hành vi sử dụng trái phép đều có thể bị khiếu nại bản quyền hoặc xử lý theo quy định.</p>
                                <p>Hình ảnh và dữ liệu này chỉ được phép sử dụng cho mục đích tra cứu, học tập và nghiên cứu cá nhân. Nghiêm cấm cào dữ liệu tự động, thương mại hóa, hoặc cắt ghép chỉnh sửa phục vụ mục đích bôi nhọ, xuyên tạc.</p>
                                <p>Toàn bộ tư liệu chỉ mang tính chất tham khảo, không có giá trị làm bằng chứng pháp lý để xử lý vi phạm.</p>
                            </div>
                        `;
                    }

                    app.ui.showAlert(
                        termsHtml,
                        downloadLogic,
                        () => {},
                        {
                            title: "Lưu ý bản quyền",
                            btnOkText: "Đồng ý",
                            btnCancelText: "Đóng"
                        }
                    );

                },
                requestDelete: async () => {
                    if (!app.user || !app.currentPhoto) return;
                    const p = app.currentPhoto;
                    
                    if (p.status === 'approved' || p.status === 'denied') {
                        const uploadedTime = new Date(p.created_at).getTime();
                        const hoursSinceUpload = (Date.now() - uploadedTime) / (1000 * 60 * 60);
                        if (hoursSinceUpload < 24) {
                            const remainingHours = Math.ceil(24 - hoursSinceUpload);
                            return app.ui.showAlert(`Ảnh này mới được đăng tải. Bạn chỉ có thể xóa hoặc yêu cầu xóa ảnh sau khi đã trôi qua 24 giờ kể từ lúc đăng (Vui lòng quay lại sau khoảng ${remainingHours} tiếng nữa). <a href="https://www.vnbusarchive.io.vn/help/1575389370343620640" target="_blank" rel="noopener noreferrer" class="underline font-bold">Tại saooo???</a>`);
                        }
                    }

                    const isPendingOrDenied = (p.status.startsWith('pending') || p.status === 'denied');
                    if (isPendingOrDenied) {
                        app.ui.showAlert(
                            "Bạn có chắc chắn muốn xóa ảnh này? Ảnh sẽ bị xóa vĩnh viễn khỏi hệ thống.",
                            async () => {
                                try {
                                    try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                                    const { data: { session } } = await window.sb.auth.getSession();
                                    if (session && p.url) {
                                        const res = await fetch('/api/delete-image', {
                                            method: 'POST',
                                            headers: {
                                                'Content-Type': 'application/json',
                                                'Authorization': `Bearer ${session.access_token}`
                                            },
                                            body: JSON.stringify({ imageUrl: p.url, photoId: p.id })
                                        });
                                        if (!res.ok) {
                                            console.warn("Lỗi khi xóa ảnh trên CDN, tiếp tục xóa DB:", await res.text());
                                        }
                                    }
                                    const { error: delErr } = await window.sb.from('photos').delete().eq('id', p.id);
                                    if (delErr) {
                                        throw new Error(delErr.message);
                                    }
                                    await app.vehicle.cleanupVehicle(p.license_plate);
                                    app.toast.show('success', 'Thành công', 'Ảnh đã được xóa vĩnh viễn khỏi hệ thống.');
                                    app.views.loadHome();
                                } catch (err) { app.ui.showAlert("Lỗi khi xóa ảnh: " + err.message); }
                            },
                            () => { console.log("Hủy xóa"); },
                            { countdown: true, btnOkText: "Xóa ảnh", btnCancelText: "Hủy bỏ", title: "Xác nhận xóa" }
                        );
                    } else {
                        try {
                            const { count, error: checkErr } = await window.sb.from('edit_requests')
                                .select('*', { count: 'exact', head: true })
                                .eq('status', 'pending')
                                .contains('new_data', { photo_id: p.id });
                            if (checkErr) throw checkErr;
                            if (count > 0) {
                                return app.ui.showAlert("Ảnh này đang có một yêu cầu chỉnh sửa hoặc xóa khác chờ duyệt. Vui lòng đợi Admin xử lý xong trước khi gửi yêu cầu mới.");
                            }
                        } catch (e) {
                            return app.ui.showAlert("Lỗi kiểm tra hệ thống: " + e.message);
                        }
                        app.ui.showPrompt("Vui lòng nhập lý do xóa ảnh này (Bắt buộc):", "", async (reason) => {
                            try {
                                try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                                const { error } = await window.sb.from('edit_requests').insert({
                                    requester_id: app.user.id,
                                    license_plate: p.license_plate,
                                    new_data: { request_type: 'delete_photo', photo_id: p.id, reason: reason },
                                    status: 'pending'
                                });
                                if (error) throw error;
                                app.ui.showAlert("Yêu cầu xóa ảnh đã được gửi và đang chờ Admin duyệt. Bạn có thể kiểm tra trạng thái trong trang Hồ sơ của tôi.");
                            } catch (err) { app.ui.showAlert("Lỗi: " + err.message); }
                        });
                    }
                }
            },

    comments: {
                page: 1,
                lastPostTime: 0,
                replyingTo: null,
                init: async (photoId) => {
                    const form = document.getElementById('comment-form-wrapper');
                    const notice = document.getElementById('comment-auth-notice');
                    const input = document.getElementById('comment-input');
                    const warning = document.getElementById('comment-warning');
                    if (app.currentPhoto && (app.currentPhoto.status.startsWith('pending') || app.currentPhoto.status === 'denied')) {
                        if (form) form.classList.add('hidden');
                        if (notice) {
                            notice.classList.remove('hidden');
                            notice.innerHTML = '<p class="text-sm text-muted-foreground font-medium">Bình luận sẽ không được mở cho các trường hợp ảnh đang chờ duyệt hoặc ảnh bị từ chối.</p>';
                        }
                        const listEl = document.getElementById('comment-list');
                        if (listEl) listEl.innerHTML = '<p class="text-center text-muted-foreground py-10 text-xs">Bình luận bị vô hiệu hóa.</p>';
                        const countEl = document.getElementById('comment-count');
                        if (countEl) countEl.innerText = '0';
                        const btnMore = document.getElementById('btn-load-more-comments');
                        if (btnMore) btnMore.classList.add('hidden');
                        return;
                    }
                    if (app.user) {
                        form?.classList.remove('hidden');
                        notice?.classList.add('hidden');
                        input?.addEventListener('input', (e) => {
                            warning?.classList.toggle('hidden', e.target.value.length === 0);
                        });
                    } else {
                        form?.classList.add('hidden');
                        if (notice) {
                            notice.classList.remove('hidden');
                            notice.innerHTML = '<p class="text-sm text-muted-foreground font-medium">Vui lòng <a href="/auth" class="font-bold text-foreground underline">đăng nhập</a> để bình luận.</p>';
                        }
                    }
                    app.comments.page = 1;
                    if (app.comments._pendingScrollCommentId) {
                        const scrollArea = document.getElementById('comment-scroll-area') || document.getElementById('comment-list');
                        if (scrollArea) {
                            requestAnimationFrame(() => scrollArea.scrollIntoView({ behavior: 'smooth', block: 'center' }));
                        }
                    }
                    app.comments.load(photoId);
                },
                load: async (photoId, append = false) => {
                    const listEl = document.getElementById('comment-list');
                    const countEl = document.getElementById('comment-count');
                    if (!listEl) return;
                    const limit = 12;
                    const from = (app.comments.page - 1) * limit;
                    const to = from + limit - 1;
                    try {
                        let parents, count, error;
                        let useThreads = true;
                        if (countEl) {
                            const { count: totalCount } = await window.sb
                                .from('photo_comments')
                                .select('*', { count: 'exact', head: true })
                                .eq('photo_id', photoId);
                            countEl.innerText = totalCount || 0;
                        }
                        const result = await window.sb
                            .from('photo_comments')
                            .select('*, profiles!inner(id, username, avatar_url, role, subroles, ban_status)', { count: 'exact' })
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .eq('photo_id', photoId)
                            .is('parent_id', null)
                            .order('created_at', { ascending: false })
                            .range(from, to);
                        parents = result.data;
                        count = result.count;
                        error = result.error;
                        if (error) {
                            useThreads = false;
                            const fallback = await window.sb
                                .from('photo_comments')
                                .select('*, profiles!inner(id, username, avatar_url, role, subroles, ban_status)', { count: 'exact' })
                                .filter('profiles.ban_status->>banned', 'neq', 'true')
                                .eq('photo_id', photoId)
                                .order('created_at', { ascending: false })
                                .range(from, to);
                            parents = fallback.data;
                            count = fallback.count;
                            error = fallback.error;
                        }
                        if (error) throw error;
                        if (app.currentPhoto && String(app.currentPhoto.id) !== String(photoId)) return;
                        const currentPath = window.location.pathname;
                        if (!currentPath.includes(`/photo/${photoId}`) && !currentPath.includes('/profile/comments')) return;
                        const btnMore = document.getElementById('btn-load-more-comments');
                        if (btnMore) btnMore.classList.toggle('hidden', count <= (to + 1));
                        let repliesMap = {};
                        if (useThreads && parents && parents.length > 0) {
                            const parentIds = parents.map(p => p.id);
                            const { data: replies } = await window.sb
                                .from('photo_comments')
                                .select('*, profiles!inner(id, username, avatar_url, role, subroles, ban_status)')
                                .filter('profiles.ban_status->>banned', 'neq', 'true')
                                .in('parent_id', parentIds)
                                .order('created_at', { ascending: true });
                            if (replies) {
                                replies.forEach(r => {
                                    if (!repliesMap[r.parent_id]) repliesMap[r.parent_id] = [];
                                    repliesMap[r.parent_id].push(r);
                                });
                            }
                        }
                        const html = (parents || []).map(c => app.comments.renderItem(c, repliesMap[c.id] || [])).join('');
                        if (append) listEl.innerHTML += html;
                        else listEl.innerHTML = html || '<p class="text-center text-muted-foreground py-10 text-xs">Chưa có bình luận nào.</p>';
                        if (app.comments._pendingScrollCommentId) {
                            const targetId = app.comments._pendingScrollCommentId;
                            app.comments._pendingScrollCommentId = null;
                            requestAnimationFrame(() => {
                                const targetEl = document.getElementById(`comment-${targetId}`);
                                if (targetEl) {
                                    const hiddenParent = targetEl.closest('[id^="reply-hidden-"]');
                                    if (hiddenParent && hiddenParent.classList.contains('hidden')) {
                                        hiddenParent.classList.remove('hidden');
                                    }
                                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                    targetEl.style.transition = 'box-shadow 0.3s ease';
                                    targetEl.style.boxShadow = '0 0 0 2px var(--ring)';
                                    setTimeout(() => { targetEl.style.boxShadow = ''; }, 2000);
                                } else {
                                    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                            });
                        }
                    } catch (e) { console.error(e); }
                },
                renderItem: (c, replies = []) => {
                    const isMe = app.user && c.user_id === app.user.id;
                    const isPhotoOwner = app.user && app.currentPhoto && app.currentPhoto.uploader_id === app.user.id;
                    const canDelete = isMe || isPhotoOwner || app.role === 'admin' || app.role === 'manager';
                    const authorDisplay = app.utils.formatProfileDisplay(c.profiles);
                    const avatar = authorDisplay.avatar;
                    let badges = authorDisplay.isBanned ? '' : app.utils.getBadgesHTML(c.user_id, c.profiles?.role, c.profiles?.subroles);
                    if (app.currentPhoto && c.user_id === app.currentPhoto.uploader_id) {
                        badges += `<span class="badge-shiny" style="background-color: var(--tone-blue-soft); border: 1px solid var(--tone-blue-border); color: var(--tone-blue-text);" title="Người đăng"><i class="fa-solid fa-pen mr-1 text-[10px]"></i> Người đăng</span>`;
                    }
                    const safeCid = app.utils.escapeJsAttr(c.id);
                    const safeAuthorName = app.utils.escapeHtml(authorDisplay.username);
                    const safeAuthorJs = app.utils.escapeJsAttr(authorDisplay.username);
                    const safeLinkJs = app.utils.escapeJsAttr(authorDisplay.linkId);
                    const safeAvatar = app.utils.escapeAttr(avatar);
                    const toolbar = app.user ? `
                        <div class="flex flex-wrap gap-1 mt-3">
                            <button class="flex items-center gap-1.5 bg-card border border-border text-foreground px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-colors hover:bg-accent" onclick="app.comments.startReply('${safeCid}', '${safeAuthorJs}')" ><i class="fa-solid fa-reply"></i> Phản hồi</button>
                            <button class="flex items-center gap-1.5 bg-card border border-border text-foreground px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-colors hover:bg-accent" onclick="app.utils.navigate('/contact')" ><i class="fa-solid fa-flag"></i> Báo cáo</button>
                            ${canDelete ? `<button class="flex items-center gap-1.5 bg-card border border-red-300 text-red-600 px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-colors hover:bg-red-50" onclick="app.comments.delete('${safeCid}')" ><i class="fa-solid fa-trash-can"></i> Xóa</button>` : ''}
                        </div>` : `
                        <div class="flex flex-wrap gap-1 mt-3">
                            ${canDelete ? `<button class="flex items-center gap-1.5 bg-card border border-red-300 text-red-600 px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-colors hover:bg-red-50" onclick="app.comments.delete('${safeCid}')" ><i class="fa-solid fa-trash-can"></i> Xóa</button>` : ''}
                        </div>`;
                    let repliesHTML = '';
                    if (replies.length > 0) {
                        const shown = replies.slice(0, 2);
                        const hidden = replies.length - 2;
                        repliesHTML = `
                        <div class="reply-group relative" id="reply-group-${c.id}" style="margin-top: 12px; margin-left: 48px; margin-right: 16px;">
                            <div style="position: absolute; left: -24px; top: 0; bottom: 10px; width: 2px; background-color: var(--border); border-radius: 4px; pointer-events: none; z-index: 0;"></div>
                        `;
                        shown.forEach(r => {
                            repliesHTML += app.comments.renderReplyItem(r);
                        });
                        if (hidden > 0) {
                            repliesHTML += `<div style="display: flex; justify-content: center; margin-top: 4px; margin-bottom: 8px;"><button class="font-inherit text-[11px] font-bold text-foreground bg-card border border-border px-4 py-1.5 rounded-lg shadow-sm transition-colors hover:bg-accent" onclick="app.comments.toggleReplies('${c.id}', ${replies.length})" id="btn-toggle-replies-${c.id}" ><i class="fa-solid fa-chevron-down" style="margin-right: 4px;"></i>Xem thêm ${hidden} phản hồi</button></div>`;
                            repliesHTML += `<div id="reply-hidden-${c.id}" class="hidden">`;
                            replies.slice(2).forEach(r => {
                                repliesHTML += app.comments.renderReplyItem(r);
                            });
                            repliesHTML += '</div>';
                        }
                        repliesHTML += '</div>';
                    }
                    return `
                    <div style="margin-bottom: 20px;">
                        <div id="comment-${app.utils.escapeAttr(c.id)}" class="bg-card border border-border shadow-sm z-10 relative p-4 rounded-2xl flex gap-3 items-start">
                            <img src="${safeAvatar}" onclick="app.views.loadUserProfile('${safeLinkJs}')" class="cursor-pointer hover:opacity-85 transition" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 1px solid var(--border); margin-top: 2px;">
                            <div style="flex: 1; min-width: 0;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; overflow-x: auto; white-space: nowrap; scrollbar-width: none;">
                                    <span onclick="app.views.loadUserProfile('${safeLinkJs}')" class="text-sm font-bold text-foreground cursor-pointer shrink-0">${safeAuthorName}</span>
                                    <div style="display: flex; gap: 4px; flex-shrink: 0; align-items: center;">
                                        ${badges}
                                    </div>
                                </div>
                                <span class="text-[11px] font-bold text-muted-foreground block mb-2"><i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${new Date(c.created_at).toLocaleString('vi-VN')}</span>
                                <p class="text-sm text-foreground leading-relaxed break-words whitespace-pre-wrap m-0">${app.utils.cleanText(c.content)}</p>
                                ${toolbar}
                            </div>
                        </div>
                        ${repliesHTML}
                    </div>`;
                },
                renderReplyItem: (r) => {
                    const isMe = app.user && r.user_id === app.user.id;
                    const isPhotoOwner = app.user && app.currentPhoto && app.currentPhoto.uploader_id === app.user.id;
                    const canDelete = isMe || isPhotoOwner || app.role === 'admin' || app.role === 'manager';
                    const authorDisplay = app.utils.formatProfileDisplay(r.profiles);
                    const avatar = authorDisplay.avatar;
                    let badges = authorDisplay.isBanned ? '' : app.utils.getBadgesHTML(r.user_id, r.profiles?.role, r.profiles?.subroles);
                    if (app.currentPhoto && r.user_id === app.currentPhoto.uploader_id) {
                        badges += `<span class="badge-shiny" style="background-color: var(--tone-blue-soft); border: 1px solid var(--tone-blue-border); color: var(--tone-blue-text);" title="Người đăng"><i class="fa-solid fa-pen mr-1 text-[10px]"></i> Người đăng</span>`;
                    }
                    const toolbar = app.user ? `
                        <div class="flex flex-wrap gap-1 mt-2">
                            <button class="flex items-center gap-1 bg-card border border-border text-foreground px-2 py-1 rounded-md font-bold text-[10px] shadow-sm transition-colors hover:bg-accent" onclick="app.utils.navigate('/contact')" ><i class="fa-solid fa-flag" style="font-size: 10px;"></i> Báo cáo</button>
                            ${canDelete ? `<button class="flex items-center gap-1 bg-card border border-red-300 text-red-600 px-2 py-1 rounded-md font-bold text-[10px] shadow-sm transition-colors hover:bg-red-50" onclick="app.comments.delete('${r.id}')" ><i class="fa-solid fa-trash-can" style="font-size: 10px;"></i> Xóa</button>` : ''}
                        </div>` : `
                        <div class="flex flex-wrap gap-1 mt-2">
                            ${canDelete ? `<button class="flex items-center gap-1 bg-card border border-red-300 text-red-600 px-2 py-1 rounded-md font-bold text-[10px] shadow-sm transition-colors hover:bg-red-50" onclick="app.comments.delete('${r.id}')" ><i class="fa-solid fa-trash-can" style="font-size: 10px;"></i> Xóa</button>` : ''}
                        </div>`;
                    const safeReplyAvatar = app.utils.escapeAttr(avatar);
                    const safeReplyLinkJs = app.utils.escapeJsAttr(authorDisplay.linkId);
                    const safeReplyAuthor = app.utils.escapeHtml(authorDisplay.username);
                    return `
                    <div id="comment-${app.utils.escapeAttr(r.id)}" class="bg-card border border-border shadow-sm z-10 relative p-3 rounded-xl flex gap-2.5 items-start mb-3">
                        <img src="${safeReplyAvatar}" onclick="app.views.loadUserProfile('${safeReplyLinkJs}')" class="cursor-pointer hover:opacity-85 transition" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 1px solid var(--border); margin-top: 2px;">
                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 2px; overflow-x: auto; white-space: nowrap; scrollbar-width: none;">
                                <span onclick="app.views.loadUserProfile('${safeReplyLinkJs}')" class="text-xs font-bold text-foreground cursor-pointer shrink-0">${safeReplyAuthor}</span>
                                <div style="display: flex; gap: 4px; flex-shrink: 0; align-items: center; transform: scale(0.8); transform-origin: left;">
                                    ${badges}
                                </div>
                            </div>
                            <span class="text-[10px] font-bold text-muted-foreground block mb-1"><i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${new Date(r.created_at).toLocaleString('vi-VN')}</span>
                            <p class="text-xs text-foreground leading-relaxed break-words whitespace-pre-wrap m-0">${app.utils.cleanText(r.content)}</p>
                            ${toolbar}
                        </div>
                    </div>`;
                },
                _compareId: (a, b) => {
                    const sa = String(a || '').trim();
                    const sb = String(b || '').trim();
                    if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
                        try {
                            const ba = BigInt(sa);
                            const bb = BigInt(sb);
                            return ba > bb ? 1 : (ba < bb ? -1 : 0);
                        } catch (e) {}
                    }
                    return sa.localeCompare(sb);
                },
                _formatRelativeTime: (isoStr) => {
                    if (!isoStr) return '';
                    const d = new Date(isoStr);
                    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
                    if (diffSec < 60) return 'Vừa xong';
                    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
                    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
                    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)} ngày trước`;
                    return d.toLocaleDateString('vi-VN');
                },
                _unreadKey: () => app.user ? `vnbus_comments_last_read_id_${app.user.id}` : null,
                _getLastReadId: () => {
                    const key = app.comments._unreadKey();
                    if (!key) return null;
                    try { return localStorage.getItem(key) || null; } catch (e) { return null; }
                },
                _setLastReadId: (id) => {
                    const key = app.comments._unreadKey();
                    if (!key || !id) return;
                    try { localStorage.setItem(key, String(id)); } catch (e) {}
                },
                updateUnreadBadge: (count) => {
                    const enabled = !!(app.beta && app.beta.has && app.beta.has('comments_studio'));
                    const text = count > 9 ? '9+ mới' : `${count} mới`;
                    ['vnb-comments-badge', 'vnb-sidebar-comments-badge'].forEach(elId => {
                        const badge = document.getElementById(elId);
                        if (!badge) return;
                        if (enabled && count > 0) {
                            badge.textContent = text;
                            badge.classList.remove('hidden');
                        } else {
                            badge.textContent = '';
                            badge.classList.add('hidden');
                        }
                    });
                },
                checkUnread: async () => {
                    if (!app.user || !(app.beta && app.beta.has && app.beta.has('comments_studio'))) {
                        app.comments.updateUnreadBadge(0);
                        return 0;
                    }
                    try {
                        const { data: myComments } = await window.sb
                            .from('photo_comments')
                            .select('id')
                            .eq('user_id', app.user.id)
                            .order('id', { ascending: false })
                            .limit(300);
                        const myIds = (myComments || []).map(c => c.id);

                        const p1 = window.sb
                            .from('photo_comments')
                            .select('id, user_id, photos!inner(uploader_id)')
                            .eq('photos.uploader_id', app.user.id)
                            .neq('user_id', app.user.id)
                            .order('id', { ascending: false })
                            .limit(30);

                        const p2 = myIds.length > 0
                            ? window.sb
                                .from('photo_comments')
                                .select('id, user_id')
                                .in('parent_id', myIds)
                                .neq('user_id', app.user.id)
                                .order('id', { ascending: false })
                                .limit(30)
                            : Promise.resolve({ data: [] });

                        const [r1, r2] = await Promise.all([p1, p2]);
                        const idsSet = new Set();
                        [...(r1.data || []), ...(r2.data || [])].forEach(c => {
                            if (c && c.id) idsSet.add(String(c.id));
                        });

                        const lastReadId = app.comments._getLastReadId();
                        let unread = 0;
                        idsSet.forEach(idStr => {
                            if (!lastReadId || app.comments._compareId(idStr, lastReadId) > 0) {
                                unread++;
                            }
                        });
                        app.comments.updateUnreadBadge(unread);
                        return unread;
                    } catch (e) {
                        return 0;
                    }
                },
                _studio: {
                    threads: [],
                    filter: 'all',
                    sort: 'newest',
                    search: '',
                    visibleLimit: 20,
                    sessionLastReadId: null,
                    latestIncomingId: null,
                    expandedReplies: {}
                },
                openDashboard: async (forceRefresh = false) => {
                    if (!app.user) return app.utils.navigate('/auth');
                    app.views.switch('comment-dashboard', false);
                    document.title = 'Quản lý bình luận | VNBUSARCHIVE';

                    const useStudio = !!(app.beta && app.beta.has && app.beta.has('comments_studio'));
                    if (useStudio) {
                        return app.comments.openStudioDashboard(forceRefresh);
                    }

                    const container = document.getElementById('dashboard-content');
                    container.innerHTML = '<p class="text-center py-20 text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tổng hợp bình luận...</p>';
                    try {
                        const { data: myComments } = await window.sb.from('photo_comments').select('id').eq('user_id', app.user.id);
                        const myCommentIds = myComments ? myComments.map(c => c.id).slice(0, 500) : []; 
                        const p1 = window.sb
                            .from('photo_comments')
                            .select('*, photos!inner(license_plate, url, uploader_id, id), profiles(username, avatar_url, role, subroles)')
                            .eq('photos.uploader_id', app.user.id);
                        let p2 = null;
                        if (myCommentIds.length > 0) {
                            p2 = window.sb
                                .from('photo_comments')
                                .select('*, photos!inner(license_plate, url, uploader_id, id), profiles(username, avatar_url, role, subroles)')
                                .in('parent_id', myCommentIds);
                        }
                        const [res1, res2] = await Promise.all([p1, p2 || Promise.resolve({ data: [] })]);
                        if (res1.error) throw res1.error;
                        if (res2.error) throw res2.error;
                        const combinedData = [...(res1.data || []), ...(res2.data || [])];
                        const uniqueDataMap = new Map();
                        combinedData.forEach(item => {
                            uniqueDataMap.set(item.id, item);
                        });
                        const data = Array.from(uniqueDataMap.values())
                                          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                        const groups = {};
                        data.forEach(c => {
                            const plate = c.photos.license_plate;
                            if (!groups[plate]) groups[plate] = { info: c.photos, comments: [] };
                            groups[plate].comments.push(c);
                        });
                        const html = Object.values(groups).map(g => `
                            <div class="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                                <div class="bg-card px-4 py-3 flex items-center gap-3 border-b border-border cursor-pointer hover:bg-accent transition" onclick="app.views.loadDetail('${app.utils.escapeJsAttr(g.info.id)}')">
                                    <img src="${app.utils.escapeAttr(app.utils.getProxiedUrl(g.info.url, 'thumb.jpg', 'thumb'))}" class="w-12 h-8 object-cover rounded shadow-sm border border-white">
                                    <span class="font-bold text-sm text-foreground">${app.utils.escapeHtml(g.info.license_plate)}</span>
                                    <span class="text-[10px] text-muted-foreground font-bold ml-auto">${g.comments.length} TƯƠNG TÁC</span>
                                </div>
                                <div class="p-3 space-y-2 bg-white/50">
                                    ${g.comments.map(c => {
                                        const isReplyToMe = myCommentIds.includes(c.parent_id);
                                        const canDelete = c.user_id === app.user.id || c.photos.uploader_id === app.user.id;
                                        const replyBadge = isReplyToMe ? `<span class="bg-blue-100 text-blue-700 text-[9px] px-1.5 py-0.5 rounded ml-2 font-bold border border-blue-200 whitespace-nowrap"><i class="fa-solid fa-reply"></i> Trả lời bạn</span>` : '';
                                        const safeCid = app.utils.escapeJsAttr(c.id);
                                        const safePid = app.utils.escapeJsAttr(g.info.id);
                                        return `
                                        <div class="flex justify-between items-start gap-3 bg-card border border-border p-3 rounded-xl shadow-sm hover:shadow-md transition cursor-pointer" onclick="app.utils.navigate('/photo/${safePid}'); setTimeout(()=> { const el = document.getElementById('comment-${safeCid}'); if(el) el.scrollIntoView({behavior: 'smooth', block: 'center'}); }, 1000);">
                                            <div class="overflow-hidden flex-1">
                                                <div class="flex items-center">
                                                    <span class="text-[11px] font-bold text-foreground">${app.utils.escapeHtml(c.profiles?.username || 'Ẩn danh')}</span>
                                                    ${replyBadge}
                                                </div>
                                                <p class="text-xs text-foreground mt-1 mb-1.5 line-clamp-2 leading-relaxed">${app.utils.escapeHtml(c.content)}</p>
                                                <span class="text-[9px] text-muted-foreground font-bold"><i class="fa-regular fa-clock mr-1"></i>${new Date(c.created_at).toLocaleString('vi-VN')}</span>
                                            </div>
                                            ${canDelete ? `<button onclick="event.stopPropagation(); app.comments.delete('${safeCid}')" class="text-red-400 hover:text-red-600 bg-red-50 p-2 rounded-lg transition shrink-0"><i class="fa-solid fa-trash-can text-sm"></i></button>` : ''}
                                        </div>
                                    `}).join('')}
                                </div>
                            </div>
                        `).join('');
                        container.innerHTML = html || '<p class="text-center py-20 text-muted-foreground">Chưa có ai bình luận trên bài đăng của bạn hoặc phản hồi lại bạn.</p>';
                    } catch (e) { container.innerHTML = '<p class="text-red-500 text-center mt-10">Lỗi: ' + app.utils.escapeHtml(e?.message || 'Không rõ lỗi') + '</p>'; }
                },
                openStudioDashboard: async (forceRefresh = false) => {
                    const listEl = document.getElementById('cs-list');
                    const loadMoreWrap = document.getElementById('cs-load-more-wrap');
                    if (!listEl) return;

                    if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
                    const skeletonCard = `
                        <div class="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-4 animate-pulse">
                            <div class="flex-1 flex gap-3 min-w-0">
                                <div class="w-9 h-9 rounded-full bg-muted shrink-0"></div>
                                <div class="flex-1 space-y-2">
                                    <div class="h-3.5 w-36 bg-muted rounded"></div>
                                    <div class="h-3 w-full bg-muted rounded"></div>
                                    <div class="h-3 w-2/3 bg-muted rounded"></div>
                                    <div class="flex gap-2 pt-2">
                                        <div class="h-7 w-20 bg-muted rounded-md"></div>
                                        <div class="h-7 w-24 bg-muted rounded-md"></div>
                                    </div>
                                </div>
                            </div>
                            <div class="md:w-48 shrink-0 space-y-2">
                                <div class="h-24 w-full bg-muted rounded-lg"></div>
                                <div class="h-3 w-24 bg-muted rounded"></div>
                            </div>
                        </div>`;
                    listEl.innerHTML = skeletonCard + skeletonCard + skeletonCard;

                    try {
                        const prevLastReadId = app.comments._getLastReadId();
                        app.comments._studio.sessionLastReadId = prevLastReadId;
                        app.comments._studio.visibleLimit = 20;

                        const { data: myComments } = await window.sb
                            .from('photo_comments')
                            .select('id, content')
                            .eq('user_id', app.user.id)
                            .order('id', { ascending: false })
                            .limit(500);
                        const myCommentMap = new Map();
                        (myComments || []).forEach(c => myCommentMap.set(String(c.id), c.content || ''));
                        const myCommentIds = Array.from(myCommentMap.keys());

                        const p1 = window.sb
                            .from('photo_comments')
                            .select('*, photos!inner(id, license_plate, url, uploader_id, route_no, operator), profiles(id, username, avatar_url, role, subroles, ban_status)')
                            .eq('photos.uploader_id', app.user.id)
                            .order('created_at', { ascending: false })
                            .limit(500);

                        const p2 = myCommentIds.length > 0
                            ? window.sb
                                .from('photo_comments')
                                .select('*, photos!inner(id, license_plate, url, uploader_id, route_no, operator), profiles(id, username, avatar_url, role, subroles, ban_status)')
                                .in('parent_id', myCommentIds)
                                .order('created_at', { ascending: false })
                                .limit(300)
                            : Promise.resolve({ data: [] });

                        const [res1, res2] = await Promise.all([p1, p2]);
                        if (res1.error) throw res1.error;
                        if (res2.error) throw res2.error;

                        const uniqueMap = new Map();
                        [...(res1.data || []), ...(res2.data || [])].forEach(c => {
                            if (c && c.id) uniqueMap.set(String(c.id), c);
                        });
                        const allComments = Array.from(uniqueMap.values());

                        // Track latest incoming comment ID (from other users) for browser unread tracking
                        let latestIncomingId = null;
                        allComments.forEach(c => {
                            if (c.user_id !== app.user.id) {
                                if (!latestIncomingId || app.comments._compareId(c.id, latestIncomingId) > 0) {
                                    latestIncomingId = String(c.id);
                                }
                            }
                        });
                        app.comments._studio.latestIncomingId = latestIncomingId;

                        // Automatically mark read in localStorage when opening dashboard (clears 9+ badge),
                        // while keeping sessionLastReadId in memory so "Mới" items remain highlighted during this visit.
                        if (latestIncomingId) {
                            app.comments._setLastReadId(latestIncomingId);
                        }
                        app.comments.updateUnreadBadge(0);

                        // Build threads:
                        // 1) Top-level comments on own photos + their replies
                        // 2) Replies to my comments on OTHER people's photos (with quoted snippet of my comment)
                        const topById = new Map();
                        const repliesByParent = new Map();

                        allComments.forEach(c => {
                            if (!c.parent_id) {
                                topById.set(String(c.id), c);
                            } else {
                                const pid = String(c.parent_id);
                                if (!repliesByParent.has(pid)) repliesByParent.set(pid, []);
                                repliesByParent.get(pid).push(c);
                            }
                        });

                        const isUnreadComment = (c) => {
                            if (!c || c.user_id === app.user.id) return false;
                            if (!prevLastReadId) return true;
                            return app.comments._compareId(c.id, prevLastReadId) > 0;
                        };

                        const threads = [];

                        // Top-level threads on own photos
                        topById.forEach((root, rootId) => {
                            const replies = (repliesByParent.get(rootId) || [])
                                .slice()
                                .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                            const chain = [root, ...replies];
                            const lastMsg = chain[chain.length - 1];
                            const hasIncoming = chain.some(m => m.user_id !== app.user.id);
                            const isReplyToMe = replies.some(r => r.user_id !== app.user.id && myCommentMap.has(rootId));
                            const hasUnread = chain.some(isUnreadComment);
                            const isUnreplied = hasIncoming && lastMsg.user_id !== app.user.id;
                            const latestAt = Math.max(...chain.map(m => new Date(m.created_at).getTime() || 0));

                            threads.push({
                                key: rootId,
                                root,
                                replies,
                                replyTargetParentId: root.id,
                                photo: root.photos,
                                quotedParent: null,
                                isReplyToMe,
                                isUnread: hasUnread,
                                isUnreplied,
                                latestAt
                            });
                        });

                        // Orphan replies (replies to my comments on someone else's photo where parent isn't in topById)
                        repliesByParent.forEach((repList, pid) => {
                            if (topById.has(pid)) return;
                            repList.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                            repList.forEach(r => {
                                if (r.user_id === app.user.id) return;
                                const unread = isUnreadComment(r);
                                // Check if user already replied after this reply in the same parent thread
                                const userRepliedAfter = repList.some(
                                    x => x.user_id === app.user.id && new Date(x.created_at) > new Date(r.created_at)
                                );
                                threads.push({
                                    key: String(r.id),
                                    root: r,
                                    replies: [],
                                    replyTargetParentId: r.parent_id,
                                    photo: r.photos,
                                    quotedParent: myCommentMap.get(pid) || null,
                                    isReplyToMe: true,
                                    isUnread: unread,
                                    isUnreplied: !userRepliedAfter,
                                    latestAt: new Date(r.created_at).getTime() || 0
                                });
                            });
                        });

                        app.comments._studio.threads = threads;
                        app.comments.studioRender();
                    } catch (e) {
                        listEl.innerHTML = `<div class="bg-card border border-border rounded-xl p-8 text-center text-sm text-red-500">Lỗi tải bình luận: ${app.utils.escapeHtml(e?.message || 'Không rõ lỗi')}</div>`;
                    }
                },
                studioSetFilter: (tab) => {
                    app.comments._studio.filter = tab || 'all';
                    app.comments._studio.visibleLimit = 20;
                    document.querySelectorAll('#cs-filter-tabs .cs-tab-btn').forEach(btn => {
                        const active = btn.dataset.csTab === app.comments._studio.filter;
                        if (active) {
                            btn.classList.remove('bg-card', 'border', 'border-border', 'text-foreground', 'hover:bg-accent');
                            btn.classList.add('bg-black', 'text-white');
                            const sp = btn.querySelector('span');
                            if (sp) { sp.classList.remove('text-muted-foreground'); sp.classList.add('opacity-75'); }
                        } else {
                            btn.classList.remove('bg-black', 'text-white');
                            btn.classList.add('bg-card', 'border', 'border-border', 'text-foreground', 'hover:bg-accent');
                            const sp = btn.querySelector('span');
                            if (sp) { sp.classList.add('text-muted-foreground'); sp.classList.remove('opacity-75'); }
                        }
                    });
                    app.comments.studioRender();
                },
                studioSetSearch: (val) => {
                    app.comments._studio.search = (val || '').trim().toLowerCase();
                    app.comments._studio.visibleLimit = 20;
                    const clearBtn = document.getElementById('cs-search-clear');
                    if (clearBtn) clearBtn.classList.toggle('hidden', !app.comments._studio.search);
                    app.comments.studioRender();
                },
                studioClearSearch: () => {
                    const input = document.getElementById('cs-search-input');
                    if (input) input.value = '';
                    app.comments.studioSetSearch('');
                },
                studioSetSort: (sortKey, label, itemEl) => {
                    app.comments._studio.sort = sortKey;
                    const labelEl = document.getElementById('cs-sort-label');
                    if (labelEl) labelEl.textContent = label;
                    const menu = document.getElementById('cs-sort-menu');
                    if (menu) {
                        menu.querySelectorAll('.filter-item').forEach(it => {
                            const isSel = it === itemEl;
                            it.classList.toggle('active', isSel);
                            const ic = it.querySelector('.check-icon');
                            if (ic) ic.classList.toggle('opacity-0', !isSel);
                        });
                        menu.classList.remove('active');
                    }
                    app.comments.studioRender();
                },
                studioMarkAllRead: () => {
                    const st = app.comments._studio;
                    if (st.latestIncomingId) {
                        app.comments._setLastReadId(st.latestIncomingId);
                        st.sessionLastReadId = st.latestIncomingId;
                    }
                    st.threads.forEach(t => { t.isUnread = false; });
                    app.comments.updateUnreadBadge(0);
                    app.comments.studioRender();
                    if (app.toast && app.toast.show) {
                        app.toast.show('success', 'Đã cập nhật', 'Tất cả bình luận đã được đánh dấu là đã đọc.');
                    }
                },
                _pendingScrollCommentId: null,
                jumpToComment: (photoId, commentId) => {
                    app.comments._pendingScrollCommentId = commentId ? String(commentId) : null;
                    app.utils.navigate(`/photo/${photoId}`);
                    setTimeout(() => {
                        const scrollArea = document.getElementById('comment-scroll-area') || document.getElementById('comment-list');
                        if (scrollArea && app.comments._pendingScrollCommentId) {
                            scrollArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 80);
                },
                studioLoadMore: () => {
                    app.comments._studio.visibleLimit += 20;
                    app.comments.studioRender();
                },
                studioToggleReplies: (key) => {
                    const st = app.comments._studio;
                    st.expandedReplies[key] = !st.expandedReplies[key];
                    const wrap = document.getElementById(`cs-replies-${key}`);
                    const icon = document.getElementById(`cs-replies-icon-${key}`);
                    if (wrap) wrap.classList.toggle('hidden', !st.expandedReplies[key]);
                    if (icon) icon.style.transform = st.expandedReplies[key] ? 'rotate(180deg)' : '';
                },
                studioToggleReplyBox: (key) => {
                    const box = document.getElementById(`cs-reply-box-${key}`);
                    if (!box) return;
                    const willOpen = box.classList.contains('hidden');
                    box.classList.toggle('hidden', !willOpen);
                    if (willOpen) {
                        const ta = document.getElementById(`cs-reply-input-${key}`);
                        if (ta) ta.focus();
                    }
                },
                studioSendReply: async (key) => {
                    if (!app.user) return app.auth.check();
                    const thread = app.comments._studio.threads.find(t => t.key === String(key));
                    if (!thread) return;
                    const ta = document.getElementById(`cs-reply-input-${key}`);
                    const btn = document.getElementById(`cs-reply-send-${key}`);
                    const content = (ta?.value || '').trim();
                    if (!content) return;

                    if (/https?:\/\/|www\.|\.com|\.vn|\.io|\.net|\.org/i.test(content)) {
                        return app.ui.showAlert('Bình luận chứa liên kết không được phép. Vui lòng xóa link và thử lại.');
                    }
                    const now = Date.now();
                    if (now - app.comments.lastPostTime < 30000) {
                        return app.ui.showAlert('<b>Rate Limit:</b> Vui lòng đợi 30 giây giữa mỗi lần bình luận.');
                    }
                    try {
                        await app.captcha.request();
                    } catch (err) {
                        if (err.message === 'CAPTCHA_CANCELLED') return;
                        return app.ui.showAlert('Lỗi xác thực Captcha.');
                    }

                    const origBtnHtml = btn ? btn.innerHTML : '';
                    if (btn) {
                        btn.disabled = true;
                        btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi...';
                    }

                    try {
                        const insertData = {
                            photo_id: thread.photo.id,
                            user_id: app.user.id,
                            content: content,
                            parent_id: thread.replyTargetParentId
                        };
                        let { data: inserted, error } = await window.sb
                            .from('photo_comments')
                            .insert(insertData)
                            .select('*')
                            .single();

                        if (error && error.message && error.message.includes('JWT')) {
                            const { data: { session: newSession } } = await window.sb.auth.refreshSession();
                            if (newSession) {
                                const retry = await window.sb.from('photo_comments').insert(insertData).select('*').single();
                                inserted = retry.data;
                                error = retry.error;
                            }
                        }
                        if (error) throw error;

                        app.comments.lastPostTime = Date.now();
                        const newReplyObj = {
                            ...(inserted || { id: 'local-' + Date.now(), ...insertData, created_at: new Date().toISOString() }),
                            photos: thread.photo,
                            profiles: {
                                id: app.user.id,
                                username: app.username || 'Bạn',
                                avatar_url: app.avatarUrl || '',
                                role: app.role || 'user',
                                subroles: app.subroles || []
                            }
                        };

                        thread.replies.push(newReplyObj);
                        thread.isUnreplied = false;
                        thread.isUnread = false;
                        thread.latestAt = new Date(newReplyObj.created_at).getTime() || Date.now();
                        app.comments._studio.expandedReplies[thread.key] = true;

                        if (app.toast && app.toast.show) {
                            app.toast.show('success', 'Đã phản hồi', 'Phản hồi của bạn đã được đăng.');
                        }
                        app.comments.studioRender();
                    } catch (err) {
                        app.ui.showAlert('Lỗi khi gửi phản hồi: ' + (err?.message || 'Không rõ lỗi'));
                        if (btn) {
                            btn.disabled = false;
                            btn.innerHTML = origBtnHtml;
                        }
                    }
                },
                studioRender: () => {
                    const listEl = document.getElementById('cs-list');
                    const loadMoreWrap = document.getElementById('cs-load-more-wrap');
                    if (!listEl) return;

                    const st = app.comments._studio;
                    const all = st.threads;

                    // Update tab counts
                    const countAll = all.length;
                    const countUnreplied = all.filter(t => t.isUnreplied).length;
                    const countUnread = all.filter(t => t.isUnread).length;
                    const countRepliesToMe = all.filter(t => t.isReplyToMe).length;

                    const setCount = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = n; };
                    setCount('cs-count-all', countAll);
                    setCount('cs-count-unreplied', countUnreplied);
                    setCount('cs-count-unread', countUnread);
                    setCount('cs-count-replies_to_me', countRepliesToMe);

                    const markReadBtn = document.getElementById('cs-btn-mark-read');
                    if (markReadBtn) markReadBtn.disabled = countUnread === 0;

                    // Filter
                    let filtered = all.filter(t => {
                        if (st.filter === 'unreplied' && !t.isUnreplied) return false;
                        if (st.filter === 'unread' && !t.isUnread) return false;
                        if (st.filter === 'replies_to_me' && !t.isReplyToMe) return false;
                        if (st.search) {
                            const q = st.search;
                            const plate = (t.photo?.license_plate || '').toLowerCase();
                            const plateDisp = app.utils.displayPlate(t.photo?.license_plate || '').toLowerCase();
                            const route = (t.photo?.route_no || '').toLowerCase();
                            const rootAuthor = (t.root?.profiles?.username || '').toLowerCase();
                            const rootText = (t.root?.content || '').toLowerCase();
                            const replyMatch = (t.replies || []).some(r =>
                                (r.content || '').toLowerCase().includes(q) ||
                                (r.profiles?.username || '').toLowerCase().includes(q)
                            );
                            if (!plate.includes(q) && !plateDisp.includes(q) && !route.includes(q) && !rootAuthor.includes(q) && !rootText.includes(q) && !replyMatch) {
                                return false;
                            }
                        }
                        return true;
                    });

                    // Sort
                    filtered.sort((a, b) => st.sort === 'oldest' ? (a.latestAt - b.latestAt) : (b.latestAt - a.latestAt));

                    if (filtered.length === 0) {
                        if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
                        let emptyIcon = 'fa-regular fa-comments';
                        let emptyTitle = 'Chưa có bình luận nào';
                        let emptySub = 'Khi có người bình luận trên ảnh của bạn hoặc trả lời bạn, chúng sẽ xuất hiện tại đây.';
                        if (st.search) {
                            emptyIcon = 'fa-solid fa-magnifying-glass';
                            emptyTitle = 'Không tìm thấy kết quả phù hợp';
                            emptySub = 'Thử tìm với từ khóa khác hoặc xóa bộ lọc tìm kiếm.';
                        } else if (st.filter === 'unreplied') {
                            emptyIcon = 'fa-regular fa-circle-check';
                            emptyTitle = 'Bạn đã phản hồi hết các bình luận!';
                            emptySub = 'Không còn bình luận nào đang chờ bạn trả lời.';
                        } else if (st.filter === 'unread') {
                            emptyIcon = 'fa-regular fa-bell-slash';
                            emptyTitle = 'Không có bình luận mới';
                            emptySub = 'Bạn đã xem hết tất cả tương tác mới nhất.';
                        } else if (st.filter === 'replies_to_me') {
                            emptyIcon = 'fa-solid fa-reply';
                            emptyTitle = 'Chưa có phản hồi nào cho bạn';
                            emptySub = 'Các phản hồi tới bình luận của bạn sẽ hiển thị tại đây.';
                        }
                        listEl.innerHTML = `
                            <div class="bg-card border border-border rounded-xl p-10 text-center shadow-sm">
                                <i class="${emptyIcon} text-3xl text-muted-foreground mb-3 block"></i>
                                <p class="text-sm font-bold text-foreground">${emptyTitle}</p>
                                <p class="text-xs text-muted-foreground mt-1">${emptySub}</p>
                            </div>`;
                        return;
                    }

                    const visible = filtered.slice(0, st.visibleLimit);
                    if (loadMoreWrap) loadMoreWrap.classList.toggle('hidden', filtered.length <= st.visibleLimit);

                    listEl.innerHTML = visible.map(t => {
                        const c = t.root;
                        const photo = t.photo || {};
                        const author = app.utils.formatProfileDisplay(c.profiles);
                        const safeKey = app.utils.escapeAttr(t.key);
                        const safeKeyJs = app.utils.escapeJsAttr(t.key);
                        const safeCidJs = app.utils.escapeJsAttr(c.id);
                        const safePidJs = app.utils.escapeJsAttr(photo.id);
                        const safeLinkJs = app.utils.escapeJsAttr(author.linkId);
                        const safeAvatar = app.utils.escapeAttr(author.avatar);
                        const safeAuthorName = app.utils.escapeHtml(author.username);
                        const canDelete = c.user_id === app.user.id || photo.uploader_id === app.user.id || app.role === 'admin' || app.role === 'manager';

                        let badges = author.isBanned ? '' : app.utils.getBadgesHTML(c.user_id, c.profiles?.role, c.profiles?.subroles);
                        if (c.user_id === photo.uploader_id) {
                            badges += `<span class="badge-shiny" style="background-color: var(--tone-blue-soft); border: 1px solid var(--tone-blue-border); color: var(--tone-blue-text);" title="Người đăng"><i class="fa-solid fa-pen mr-1 text-[10px]"></i> Người đăng</span>`;
                        }

                        const statusPills = [
                            t.isUnread ? `<span class="vnb-news-badge !ml-0">Mới</span>` : '',
                            t.isReplyToMe ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-blue-soft); border: 1px solid var(--tone-blue-border); color: var(--tone-blue-text);"><i class="fa-solid fa-reply text-[9px]"></i> Trả lời bạn</span>` : ''
                        ].filter(Boolean).join('');

                        const quotedHtml = t.quotedParent ? `
                            <div class="mt-2 mb-2 pl-2.5 border-l-2 border-border text-xs text-muted-foreground line-clamp-2">
                                <span class="font-semibold">Bình luận của bạn:</span> ${app.utils.escapeHtml(t.quotedParent)}
                            </div>` : '';

                        const isExpanded = !!st.expandedReplies[t.key];
                        const repliesHtml = t.replies.length > 0 ? `
                            <div class="mt-3 pt-2.5 border-t border-border">
                                <button type="button" onclick="app.comments.studioToggleReplies('${safeKeyJs}')" class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition">
                                    <i id="cs-replies-icon-${safeKey}" class="fa-solid fa-chevron-down text-[10px] transition-transform" style="${isExpanded ? 'transform: rotate(180deg);' : ''}"></i>
                                    <span>${t.replies.length} phản hồi</span>
                                </button>
                                <div id="cs-replies-${safeKey}" class="${isExpanded ? '' : 'hidden'} mt-2.5 space-y-2 pl-3 border-l-2 border-border">
                                    ${t.replies.map(r => {
                                        const rAuth = app.utils.formatProfileDisplay(r.profiles);
                                        const rCanDel = r.user_id === app.user.id || photo.uploader_id === app.user.id || app.role === 'admin' || app.role === 'manager';
                                        const rSafeIdJs = app.utils.escapeJsAttr(r.id);
                                        const rSafeLinkJs = app.utils.escapeJsAttr(rAuth.linkId);
                                        return `
                                        <div class="flex items-start gap-2.5 bg-muted/40 rounded-lg p-2.5 border border-border">
                                            <img src="${app.utils.escapeAttr(rAuth.avatar)}" onclick="app.views.loadUserProfile('${rSafeLinkJs}')" class="w-6 h-6 rounded-full object-cover border border-border shrink-0 mt-0.5 cursor-pointer">
                                            <div class="flex-1 min-w-0">
                                                <div class="flex items-center gap-1.5 flex-wrap">
                                                    <span onclick="app.views.loadUserProfile('${rSafeLinkJs}')" class="text-xs font-bold text-foreground cursor-pointer hover:underline">${app.utils.escapeHtml(rAuth.username)}</span>
                                                    ${r.user_id === app.user.id ? `<span class="text-[10px] text-muted-foreground font-semibold">(Bạn)</span>` : ''}
                                                    <span class="text-[10px] text-muted-foreground" title="${new Date(r.created_at).toLocaleString('vi-VN')}">• ${app.comments._formatRelativeTime(r.created_at)}</span>
                                                </div>
                                                <p class="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap break-words">${app.utils.cleanText(r.content)}</p>
                                            </div>
                                            ${rCanDel ? `<button type="button" onclick="app.comments.delete('${rSafeIdJs}')" class="text-muted-foreground hover:text-red-500 p-1 text-xs shrink-0 transition" title="Xóa phản hồi"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                                        </div>`;
                                    }).join('')}
                                </div>
                            </div>` : '';

                        const plateDisplay = app.utils.displayPlate(photo.license_plate || '');
                        const subMeta = [photo.route_no && photo.route_no !== '---' ? `Tuyến ${photo.route_no}` : '', photo.operator || ''].filter(Boolean).join(' • ');
                        const thumbUrl = photo.url ? app.utils.getProxiedUrl(photo.url, 'thumb.jpg', 'thumb') : '';

                        return `
                        <div class="bg-card border border-border rounded-xl p-4 shadow-sm hover:border-ring transition-colors">
                            <div class="flex flex-col md:flex-row gap-4 items-start">
                                <!-- Left: Comment + Actions + Inline Reply + Thread -->
                                <div class="flex-1 min-w-0 w-full flex gap-3 items-start">
                                    <img src="${safeAvatar}" onclick="app.views.loadUserProfile('${safeLinkJs}')" class="w-9 h-9 rounded-full object-cover border border-border shrink-0 mt-0.5 cursor-pointer hover:opacity-85 transition">
                                    <div class="flex-1 min-w-0">
                                        <div class="flex items-center gap-1.5 flex-wrap">
                                            <span onclick="app.views.loadUserProfile('${safeLinkJs}')" class="text-sm font-bold text-foreground cursor-pointer hover:underline">${safeAuthorName}</span>
                                            ${badges}
                                            ${statusPills}
                                            <span class="text-[11px] text-muted-foreground font-medium" title="${new Date(c.created_at).toLocaleString('vi-VN')}">• ${app.comments._formatRelativeTime(c.created_at)}</span>
                                        </div>
                                        ${quotedHtml}
                                        <p class="text-sm text-foreground mt-1.5 leading-relaxed whitespace-pre-wrap break-words">${app.utils.cleanText(c.content)}</p>

                                        <!-- Action Bar (Pressed-Corner Group) -->
                                        <div class="flex flex-wrap items-center gap-1 mt-3">
                                            <button type="button" onclick="app.comments.studioToggleReplyBox('${safeKeyJs}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition">
                                                <i class="fa-solid fa-reply"></i> Phản hồi
                                            </button>
                                            <button type="button" onclick="app.comments.jumpToComment('${safePidJs}', '${safeCidJs}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition">
                                                <i class="fa-solid fa-arrow-up-right-from-square"></i> Xem
                                            </button>
                                            ${canDelete ? `<button type="button" onclick="app.comments.delete('${safeCidJs}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-red-500 text-red-600 text-xs font-bold rounded-md transition"><i class="fa-solid fa-trash-can"></i> Xóa</button>` : ''}
                                        </div>

                                        <!-- Inline Reply Box -->
                                        <div id="cs-reply-box-${safeKey}" class="hidden mt-3 space-y-2">
                                            <textarea id="cs-reply-input-${safeKey}" rows="2" onkeydown="if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();app.comments.studioSendReply('${safeKeyJs}');}" placeholder="Phản hồi ${app.utils.escapeAttr(author.username)}... (Ctrl+Enter để gửi)" class="w-full bg-background border border-border rounded-md p-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-ring resize-y"></textarea>
                                            <div class="flex items-center gap-1">
                                                <button type="button" id="cs-reply-send-${safeKey}" onclick="app.comments.studioSendReply('${safeKeyJs}')" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-black text-white text-xs font-bold rounded-md transition">
                                                    <i class="fa-solid fa-paper-plane"></i> Gửi phản hồi
                                                </button>
                                                <button type="button" onclick="app.comments.studioToggleReplyBox('${safeKeyJs}')" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition">
                                                    Hủy
                                                </button>
                                            </div>
                                        </div>

                                        ${repliesHtml}
                                    </div>
                                </div>

                                <!-- Right: Photo Context Card (YouTube Studio style) -->
                                <div onclick="app.views.loadDetail('${safePidJs}')" class="w-full md:w-48 shrink-0 flex md:flex-col items-center md:items-stretch gap-3 md:gap-2 p-2 md:p-0 rounded-lg md:rounded-none bg-muted/40 md:bg-transparent border border-border md:border-0 cursor-pointer group">
                                    <div class="w-24 h-14 md:w-full md:h-24 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                                        ${thumbUrl ? `<img loading="lazy" decoding="async" src="${app.utils.escapeAttr(thumbUrl)}" alt="${app.utils.escapeAttr(plateDisplay)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">` : ''}
                                    </div>
                                    <div class="min-w-0 flex-1">
                                        <p class="text-xs font-bold text-foreground truncate group-hover:underline">${app.utils.escapeHtml(plateDisplay || 'Không rõ biển số')}</p>
                                        ${subMeta ? `<p class="text-[11px] text-muted-foreground truncate mt-0.5">${app.utils.escapeHtml(subMeta)}</p>` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>`;
                    }).join('');
                },
                post: async () => {
                    const input = document.getElementById('comment-input');
                    const content = input?.value.trim();
                    if (!content || !app.currentPhoto) return;
                    if (app.currentPhoto.status.startsWith('pending') || app.currentPhoto.status === 'denied') {
                        return app.ui.showAlert("Hành vi bị từ chối. Không thể bình luận trên ảnh chưa được duyệt!");
                    }
                    if (/https?:\/\/|www\.|\.com|\.vn|\.io|\.net|\.org/i.test(content)) {
                        return app.ui.showAlert("Bình luận chứa liên kết không được phép. Vui lòng xóa link và thử lại.");
                    }
                    const now = Date.now();
                    if (now - app.comments.lastPostTime < 30000) {
                        return app.ui.showAlert("<b>Rate Limit:</b> Vui lòng đợi 30 giây.");
                    }
                    try {
                        await app.captcha.request();
                    } catch (err) {
                        if (err.message === "CAPTCHA_CANCELLED") return;
                        return app.ui.showAlert("Lỗi xác thực Captcha.");
                    }
                    const btn = document.getElementById('btn-post-comment');
                    btn.disabled = true;
                    const insertData = {
                        photo_id: app.currentPhoto.id,
                        user_id: app.user.id,
                        content: content
                    };
                    if (app.comments.replyingTo) {
                        insertData.parent_id = app.comments.replyingTo;
                    }
                    const fakeId = 'temp-' + Date.now();
                    const listEl = document.getElementById('comment-list');
                    if (listEl) {
                        const fakeHtml = app.comments.renderItem({
                            id: fakeId,
                            user_id: app.user.id,
                            content: content,
                            created_at: new Date().toISOString(),
                            profiles: { username: app.username || 'Bạn', avatar_url: app.user.user_metadata?.avatar_url || '' }
                        }, []);
                        const modifiedFakeHtml = fakeHtml.replace('<div class="flex justify-between items-start gap-3 bg-card border border-border', '<div id="'+fakeId+'" class="flex justify-between items-start gap-3 bg-card border border-border opacity-70').replace('</div>\n <button', '<span class="text-[10px] text-blue-500 font-bold ml-2">Đang gửi...</span></div>\n <button');
                        if (listEl.innerHTML.includes('Chưa có bình luận')) listEl.innerHTML = '';
                        listEl.insertAdjacentHTML('afterbegin', modifiedFakeHtml);
                        input.value = '';
                    }
                    let { error } = await window.sb.from('photo_comments').insert(insertData);
                    if (error && error.message && error.message.includes('JWT')) {
                        const { data: { session: newSession } } = await window.sb.auth.refreshSession();
                        if (newSession) {
                            const retry = await window.sb.from('photo_comments').insert(insertData);
                            error = retry.error;
                        } else {
                            app.ui.showAlert('Phiên đã hết hạn. Vui lòng tải lại trang và đăng nhập lại.');
                        }
                    }
                    if (error && app.comments.replyingTo) {
                        delete insertData.parent_id;
                        const retry = await window.sb.from('photo_comments').insert(insertData);
                        error = retry.error;
                        if (!error) app.comments.cancelReply();
                    }
                    if (error) {
                        app.ui.showAlert("Lỗi: " + error.message);
                        const fakeEl = document.getElementById(fakeId);
                        if(fakeEl) fakeEl.remove();
                    }
                    else {
                        document.getElementById('comment-warning')?.classList.add('hidden');
                        app.comments.cancelReply();
                        app.comments.lastPostTime = now;
                        app.comments.page = 1;
                        app.comments.load(app.currentPhoto.id);
                    }
                    btn.disabled = false;
                },
                delete: async (id) => {
                    app.ui.showAlert("Bạn có chắc chắn muốn xóa bình luận này? (Các phản hồi bên trong cũng sẽ bị xóa theo)", async () => {
                        const { error } = await window.sb.from('photo_comments').delete().or(`id.eq.${id},parent_id.eq.${id}`);
                        if (error) return app.ui.showAlert("Lỗi: " + error.message);
                        if (app.currentViewMode === 'comment-dashboard') app.comments.openDashboard();
                        else if (app.adminTab === 'comments') app.admin.loadTab('comments');
                        else app.comments.load(app.currentPhoto.id);
                    }, () => {
                    }, { title: "Xác nhận xóa", btnOkText: "Xóa", btnCancelText: "Hủy bỏ" });
                },
                loadMore: () => {
                    app.comments.page++;
                    app.comments.load(app.currentPhoto.id, true);
                },
                startReply: (commentId, username) => {
                    app.comments.replyingTo = commentId;
                    const indicator = document.getElementById('reply-indicator');
                    const nameEl = document.getElementById('reply-to-name');
                    if (indicator && nameEl) {
                        nameEl.textContent = username || 'Ẩn danh';
                        indicator.classList.remove('hidden');
                    }
                    const input = document.getElementById('comment-input');
                    if (input) {
                        input.placeholder = `Trả lời ${username}...`;
                        input.focus();
                    }
                },
                cancelReply: () => {
                    app.comments.replyingTo = null;
                    const indicator = document.getElementById('reply-indicator');
                    if (indicator) indicator.classList.add('hidden');
                    const input = document.getElementById('comment-input');
                    if (input) input.placeholder = 'Viết bình luận...';
                },
                toggleReplies: (commentId, total) => {
                    const hidden = document.getElementById(`reply-hidden-${commentId}`);
                    const btn = document.getElementById(`btn-toggle-replies-${commentId}`);
                    if (!hidden || !btn) return;
                    const isHidden = hidden.classList.contains('hidden');
                    hidden.classList.toggle('hidden');
                    const remaining = total - 2;
                    btn.textContent = isHidden ? 'Ẩn bớt phản hồi' : `Xem thêm ${remaining} phản hồi`;
                }
            },

    edit: {
                isEditing: false,
                toggleInlineEdit: () => {
                    if (!app.user) return app.auth.check();
                    const formInputs = document.querySelectorAll('#inline-edit-form .info-input');
                    const actions = document.getElementById('edit-actions');
                    const triggerContainer = document.getElementById('edit-trigger-container');
                    const notice = document.getElementById('edit-mode-notice');
                    const noticeText = document.getElementById('edit-notice-text');
                    const btnSave = document.getElementById('btn-save-inline');
                    app.edit.isEditing = !app.edit.isEditing;
                    if (app.edit.isEditing) {
                        formInputs.forEach(input => {
                            if (input.tagName === 'SELECT') {
                                input.classList.remove('pointer-events-none', 'appearance-none', 'bg-transparent', 'cursor-default', 'hidden');
                                input.classList.add('cursor-pointer', 'bg-card');
                                if (input.id === 'info-type') {
                                    const typeDisplay = document.getElementById('info-type-display');
                                    if (typeDisplay) typeDisplay.classList.add('hidden');
                                }
                            } 
                            else {
                                if (input.id !== 'info-plate' && input.id !== 'info-date' && input.id !== 'info-route') input.readOnly = false;
                                if (input.id === 'info-route') {
                                    input.readOnly = true;
                                    input.classList.add('cursor-pointer', 'bg-card');
                                }
                                if (input.id === 'info-note') {
                                    const displayDiv = document.getElementById('info-note-display');
                                    if (displayDiv) displayDiv.classList.add('hidden');
                                    input.classList.remove('hidden', 'cursor-not-allowed');
                                    input.classList.add('bg-card', 'focus:ring-2', 'focus:ring-black', 'block');
                                }
                            }
                        });
                        const provBtn = document.getElementById('info-province-btn');
                        const provCaret = document.getElementById('info-province-caret');
                        if (provBtn) {
                            provBtn.disabled = false;
                            provBtn.classList.remove('border-transparent');
                            provBtn.classList.add('border-border');
                        }
                        if (provCaret) provCaret.classList.remove('hidden');
                        actions.classList.remove('hidden');
                        actions.classList.add('flex');
                        if (triggerContainer) triggerContainer.classList.add('hidden');
                        notice.classList.remove('hidden');
                        noticeText.innerText = "Bạn đang ở chế độ chỉnh sửa (Ngày chụp đã được khóa cố định). Thay đổi sẽ được gửi yêu cầu duyệt hoặc cập nhật trực tiếp tùy quyền hạn.";
                        if (app.role === 'admin' || app.role === 'manager') {
                            btnSave.innerText = "Lưu thông tin";
                            document.getElementById('info-plate').readOnly = false;
                        } else {
                            btnSave.innerText = "Lưu thông tin";
                        }
                        app.utils.checkRouteStatus(document.getElementById('info-route').value, 'info-operator', 'info-operator-row');
                        if (app.beta && app.beta.syncPhotoDetailNote) app.beta.syncPhotoDetailNote();
                    } else {
                        app.edit.cancel();
                    }
                },
                cancel: () => {
                    const formInputs = document.querySelectorAll('#inline-edit-form .info-input');
                    formInputs.forEach(input => {
                        if (input.tagName === 'SELECT') {
                            input.classList.add('pointer-events-none', 'appearance-none', 'bg-transparent', 'cursor-default');
                            input.classList.remove('cursor-pointer', 'bg-card');
                            if (input.id === 'info-type') {
                                input.classList.add('hidden');
                                const typeDisplay = document.getElementById('info-type-display');
                                if (typeDisplay) {
                                    typeDisplay.textContent = input.value === 'coach' ? 'Xe khách' : 'Xe buýt';
                                    typeDisplay.classList.remove('hidden');
                                }
                            }
                        }
                        else {
                            input.readOnly = true;
                            if (input.id === 'info-route') {
                                input.classList.remove('cursor-pointer', 'bg-card');
                            }
                            if (input.id === 'info-note') {
                                const displayDiv = document.getElementById('info-note-display');
                                if (displayDiv) displayDiv.classList.remove('hidden');
                                input.classList.add('hidden', 'cursor-not-allowed');
                                input.classList.remove('bg-card', 'focus:ring-2', 'focus:ring-black', 'block');
                            }
                        }
                    });
                    const provBtn = document.getElementById('info-province-btn');
                    const provCaret = document.getElementById('info-province-caret');
                    const provMenu = document.getElementById('info-province-menu');
                    if (provBtn) {
                        provBtn.disabled = true;
                        provBtn.classList.add('border-transparent');
                        provBtn.classList.remove('border-border');
                    }
                    if (provCaret) provCaret.classList.add('hidden');
                    if (provMenu) provMenu.classList.remove('active');
                    const triggerContainer = document.getElementById('edit-trigger-container');
                    if (triggerContainer) triggerContainer.classList.remove('hidden');
                    document.getElementById('edit-actions').classList.add('hidden');
                    document.getElementById('edit-actions').classList.remove('flex');
                    document.getElementById('edit-mode-notice').classList.add('hidden');
                    app.edit.isEditing = false;
                    if (app.beta && app.beta.syncPhotoDetailNote) app.beta.syncPhotoDetailNote();
                },
                submitInline: async (e) => {
                    e.preventDefault();
                    if (!app.user) return;
                    const btn = document.getElementById('btn-save-inline');
                    const originalText = btn.innerText;
                    btn.innerText = "Đang xử lý..."; btn.disabled = true;
                    const routeEl = document.getElementById('info-route');
                    let fullRouteName = (routeEl?.dataset?.routeName || routeEl?.value || '').trim();
                    const infoType = document.getElementById('info-type')?.value;
                    if (infoType !== 'coach' && fullRouteName && !fullRouteName.includes(' - ') && (!app.route?.specialRoutes || !app.route.specialRoutes.includes(fullRouteName))) {
                        const provFromPlate = document.getElementById('info-plate')?.value ? app.utils.getProvinceFromPlate(document.getElementById('info-plate').value) : '';
                        if (provFromPlate && provFromPlate !== 'Không xác định' && provFromPlate !== 'Biển tạm') {
                            fullRouteName = `${fullRouteName} - ${provFromPlate}`;
                        }
                    }
                    const payload = {
                        license_plate: document.getElementById('info-plate').value.replace(/[^A-Z0-9-]/gi, '').toUpperCase(),
                        operator: document.getElementById('info-operator').value,
                        type: document.getElementById('info-type').value,
                        route: fullRouteName,
                        model: document.getElementById('info-model').value,
                        location: document.getElementById('info-location').value,
                        note: document.getElementById('info-note').value,
                        taken_at: app.currentPhoto.taken_at || null
                    };
                    let missingFields = [];
                    if (!payload.type) missingFields.push("Loại xe");
                    if (!payload.license_plate) missingFields.push("Biển kiểm soát");
                    if (!payload.route) missingFields.push("Mã số tuyến / Lộ trình");
                    if (!payload.operator) missingFields.push("Đơn vị vận hành");
                    if (!payload.model) missingFields.push("Dòng xe (Model)");
                    if (!payload.location) missingFields.push("Vị trí chụp");
                    if (missingFields.length > 0) {
                        let msg = `Vui lòng điền đủ các trường bắt buộc: <b>${missingFields.join(', ')}</b>.`;
                        btn.innerText = originalText; btn.disabled = false;
                        return app.ui.showAlert(msg, null, null, { title: "Thiếu thông tin" });
                    }
                    if (app.role !== 'admin' && app.role !== 'manager') {
                        try { await app.captcha.request(); } catch (err) {
                            if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha.");
                            btn.innerText = originalText; btn.disabled = false;
                            return;
                        }
                    }
                    try {
                        const takenAtChanged = false; 
                        if (takenAtChanged || payload.license_plate !== app.currentPhoto.license_plate) {
                            const targetDate = payload.taken_at || app.currentPhoto.taken_at;
                            if (targetDate) {
                                const datePart = targetDate.split('T')[0];
                                const { data: existingPhotos, error: checkErr } = await window.sb
                                    .from('photos')
                                    .select('id, taken_at')
                                    .eq('uploader_id', app.currentPhoto.uploader_id)
                                    .eq('license_plate', payload.license_plate)
                                    .neq('id', app.currentPhoto.id)
                                    .neq('status', 'denied');
                                if (!checkErr && existingPhotos && existingPhotos.length > 0) {
                                    const isDuplicateDate = existingPhotos.some(p => p.taken_at && p.taken_at.split('T')[0] === datePart);
                                    if (isDuplicateDate) {
                                        const displayDate = datePart.split('-').reverse().join('/');
                                        app.ui.showAlert(`Lỗi: Tài khoản này đã có ảnh của xe <b>${payload.license_plate}</b> vào ngày <b>${displayDate}</b> rồi. Không thể đổi thành ngày/biển số này để tránh trùng lặp 1 xe/1 ngày.`);
                                        btn.innerText = originalText; btn.disabled = false;
                                        return;
                                    }
                                }
                            }
                        }
                        const beforeSnapshot = {
                            photo_id: app.currentPhoto.id,
                            taken_at: app.currentPhoto.taken_at,
                            license_plate: app.currentPhoto.license_plate,
                            location: app.currentPhoto.location,
                            note: app.currentPhoto.note,
                            operator: app.currentPhoto.operator || app.currentVehicle?.operator,
                            type: app.currentPhoto.type || app.currentVehicle?.type,
                            route_no: app.currentPhoto.route_no || app.currentVehicle?.route_no,
                            model: app.currentPhoto.model || app.currentVehicle?.model
                        };
                        if (app.user.id === app.currentPhoto.uploader_id || app.role === 'admin' || app.role === 'manager') {
                            if (takenAtChanged) {
                                await window.sb.from('photos').update({ taken_at: payload.taken_at }).eq('id', app.currentPhoto.id);
                                app.currentPhoto.taken_at = payload.taken_at;
                            }
                        }
                        const routeVal = (payload.route || '').trim();
                        const isCoach = payload.type === 'coach';
                        const routeNoVal = (!isCoach && routeVal && routeVal.includes(' - ')) ? routeVal.split(' - ')[0].trim() : routeVal;
                        const borrowedVal = (!isCoach && routeVal && routeVal.includes(' - ')) ? routeVal : null;
                        if (app.role === 'admin' || app.role === 'manager') {
                            const { error: vError } = await window.sb.from('vehicles').upsert({
                                license_plate: payload.license_plate,
                                model: payload.model
                            }, { onConflict: 'license_plate' });
                            if (vError) throw vError;
                            const { error: pError } = await window.sb.from('photos').update({
                                license_plate: payload.license_plate,
                                location: payload.location,
                                note: payload.note,
                                operator: payload.operator,
                                type: payload.type,
                                route_no: routeNoVal,
                                borrowed_route: borrowedVal
                            }).eq('id', app.currentPhoto.id);
                            if (pError) throw pError;
                            const afterSnapshot = {
                                photo_id: app.currentPhoto.id,
                                taken_at: takenAtChanged ? payload.taken_at : beforeSnapshot.taken_at,
                                license_plate: payload.license_plate,
                                location: payload.location,
                                note: payload.note,
                                operator: payload.operator,
                                type: payload.type,
                                route_no: routeNoVal,
                                borrowed_route: borrowedVal,
                                model: payload.model
                            };
                            app.admin.logAction(
                                'update_photo_info_direct',
                                app.currentPhoto.id,
                                { taken_at_changed: takenAtChanged, before: beforeSnapshot, after: afterSnapshot }
                            );
                            const isPlateChanged = beforeSnapshot.license_plate !== payload.license_plate;
                            if (isPlateChanged || takenAtChanged || beforeSnapshot.operator !== payload.operator || beforeSnapshot.route_no !== routeNoVal) {
                                await app.vehicle.syncHistoryOnPhotoEdit(
                                    payload.license_plate,
                                    takenAtChanged ? payload.taken_at : beforeSnapshot.taken_at,
                                    { operator: beforeSnapshot.operator, route_no: beforeSnapshot.route_no },
                                    { operator: payload.operator, route_no: routeNoVal },
                                    isPlateChanged
                                );
                            }
                            app.toast.show('success', 'Lưu thành công', 'Dữ liệu của ảnh này đã được cập nhật.');
                            if (isPlateChanged) {
                                await app.vehicle.cleanupVehicle(beforeSnapshot.license_plate);
                            }
                            await app.vehicle.cleanupVehicle(payload.license_plate);
                            app.currentPhoto.license_plate = payload.license_plate;
                            app.currentPhoto.location = payload.location;
                            app.currentPhoto.note = payload.note;
                            app.currentPhoto.operator = payload.operator;
                            app.currentPhoto.type = payload.type;
                            app.currentPhoto.route_no = routeNoVal;
                            app.currentPhoto.borrowed_route = borrowedVal;
                            const elInfoRoute = document.getElementById('info-route');
                            if (elInfoRoute) {
                                elInfoRoute.value = routeNoVal;
                                elInfoRoute.dataset.routeName = routeVal;
                                if (borrowedVal) elInfoRoute.dataset.borrowed = borrowedVal;
                                else delete elInfoRoute.dataset.borrowed;
                            }
                            if (app.currentVehicle) {
                                app.currentVehicle.model = payload.model;
                            }
                            document.getElementById('detail-title').innerText = `${payload.license_plate} - ${payload.operator}`;
                            document.getElementById('crumb-model').innerText = payload.license_plate;
                            document.getElementById('info-plate').value = payload.license_plate;
                            app.edit.cancel();
                        } else {
                            const { count, error: checkErr } = await window.sb.from('edit_requests')
                                .select('*', { count: 'exact', head: true })
                                .eq('status', 'pending')
                                .contains('new_data', { photo_id: app.currentPhoto.id });
                            if (checkErr) throw checkErr;
                            if (count > 0) {
                                btn.innerText = originalText; btn.disabled = false;
                                return app.ui.showAlert("Ảnh này đang có một yêu cầu chỉnh sửa hoặc xóa khác chờ duyệt. Vui lòng đợi Admin xử lý xong trước khi gửi yêu cầu mới.");
                            }
                            const reqData = {
                                requester_id: app.user.id,
                                license_plate: payload.license_plate,
                                new_data: {
                                    ...payload,
                                    route_no: routeNoVal,
                                    borrowed_route: borrowedVal,
                                    request_type: 'update_vehicle_info',
                                    photo_id: app.currentPhoto.id
                                },
                                status: 'pending'
                            };
                            const { data, error } = await window.sb.from('edit_requests').insert(reqData).select().single();
                            if (error) throw error;
                            app.ui.showAlert("Yêu cầu chỉnh sửa đã được gửi và đang chờ Admin duyệt. Bạn có thể kiểm tra trạng thái trong trang Hồ sơ của tôi.");
                            app.edit.cancel();
                        }
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                        console.error(err);
                    } finally {
                        btn.innerText = originalText; btn.disabled = false;
                    }
                }
            }
});
document.addEventListener('click', (e) => {
    const sortMenu = document.getElementById('cs-sort-menu');
    const sortBtn = document.getElementById('cs-sort-btn');
    if (sortMenu && sortMenu.classList.contains('active') && !sortMenu.contains(e.target) && (!sortBtn || !sortBtn.contains(e.target))) {
        sortMenu.classList.remove('active');
    }
});
