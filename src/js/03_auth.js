
Object.assign(window.app, {
    auth: {
        mode: 'login',
                uuidTimeout: null,
                unverifiedEmail: null,
                showVerificationModal: (email) => {
                    app.auth.unverifiedEmail = email;
                    const modal = document.getElementById('email-verify-modal');
                    const content = document.getElementById('email-verify-content');
                    if(document.getElementById('verify-modal-email')) document.getElementById('verify-modal-email').innerText = email;
                    modal.classList.remove('hidden');
                    setTimeout(() => {
                        content.classList.remove('scale-95', 'opacity-0');
                        content.classList.add('scale-100', 'opacity-100');
                    }, 10);
                },
                resendVerification: async () => {
                    const btn = document.getElementById('btn-resend-verify');
                    const origHTML = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi...';
                    btn.disabled = true;
                    try {
                        const res = await fetch('/api/auth/resend', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: app.auth.unverifiedEmail })
                        });
                        const data = await res.json().catch(() => ({ success: false, error: `Lỗi máy chủ (HTTP ${res.status})` }));
                        if (!res.ok || !data.success) {
                            throw new Error(data.error || 'Không thể gửi lại email xác minh.');
                        }
                        app.ui.showAlert("Đã gửi lại link xác minh. Vui lòng kiểm tra hộp thư (cả mục Spam).");
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                    } finally {
                        btn.innerHTML = origHTML;
                        btn.disabled = false;
                    }
                },
                logoutUnverified: async () => {
                    await window.sb.auth.signOut();
                    sessionStorage.removeItem('VNBA_SESS_AUTH');
                    window.location.href = '/auth'; 
                },
                signInWithProvider: async (provider) => {
                    let captchaResponse;
                    try {
                        captchaResponse = await app.captcha.request();
                    } catch (err) {
                        if (err.message === "CAPTCHA_CANCELLED") return;
                        return app.ui.showAlert("Lỗi xác thực Captcha.");
                    }
                    try {
                        const { error } = await window.sb.auth.signInWithOAuth({
                            provider: provider,
                            options: {
                                captchaToken: captchaResponse,
                                redirectTo: window.location.origin
                            }
                        });
                        if (error) throw error;
                    } catch (err) {
                        app.ui.showAlert("Lỗi đăng nhập: " + err.message);
                    }
                },
                revealUUID: () => {},
                submitForm: async (e) => {
                    e.preventDefault();
                    const emailInputEl = document.getElementById('auth-email');
                    const passwordInputEl = document.getElementById('auth-password');
                    const email = emailInputEl ? emailInputEl.value.trim() : '';
                    const password = passwordInputEl ? passwordInputEl.value : '';
                    const msgEl = document.getElementById('auth-msg');
                    const btn = document.getElementById('auth-submit-btn');
                    const originalHTML = btn ? btn.innerHTML : '';
                    if (msgEl) msgEl.innerText = "";

                    // Validate form inputs BEFORE opening CAPTCHA so invalid submissions never open CAPTCHA
                    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (app.auth.mode === 'login') {
                        if (!email) {
                            if (msgEl) msgEl.innerText = "Vui lòng nhập email hoặc tên hiển thị.";
                            return;
                        }
                        if (!password) {
                            if (msgEl) msgEl.innerText = "Vui lòng nhập mật khẩu.";
                            return;
                        }
                    } else if (app.auth.mode === 'register') {
                        const username = (document.getElementById('auth-username')?.value || '').trim();
                        if (!username) {
                            if (msgEl) msgEl.innerText = "Vui lòng nhập tên hiển thị.";
                            return;
                        }
                        if (!app.utils.isValidUsername(username)) {
                            if (msgEl) msgEl.innerText = "Tên hiển thị từ 3 đến 20 ký tự, chỉ gồm chữ cái, số và dấu cách.";
                            return;
                        }
                        const lowerName = username.toLowerCase();
                        if (lowerName === 'người dùng bị cấm' || lowerName === 'nguoi dung bi cam' || lowerName.includes('bị cấm') || lowerName.includes('bi cam')) {
                            if (msgEl) msgEl.innerText = "Tên hiển thị này thuộc danh sách hạn chế. Vui lòng chọn tên khác.";
                            return;
                        }
                        if (!email || !emailRe.test(email)) {
                            if (msgEl) msgEl.innerText = "Địa chỉ email không hợp lệ.";
                            return;
                        }
                        if (!password || password.length < 8 || password.length > 128) {
                            if (msgEl) msgEl.innerText = "Mật khẩu phải từ 8 đến 128 ký tự.";
                            return;
                        }
                        const agreeCheckbox = document.getElementById('auth-agree-terms');
                        if (agreeCheckbox && !agreeCheckbox.checked) {
                            if (msgEl) msgEl.innerText = "Vui lòng đồng ý với Chính sách VNBUSARCHIVE trước khi đăng ký.";
                            return;
                        }
                    } else if (app.auth.mode === 'forgot') {
                        if (!email || !emailRe.test(email)) {
                            if (msgEl) msgEl.innerText = "Vui lòng nhập địa chỉ email hợp lệ.";
                            return;
                        }
                    } else if (app.auth.mode === 'recovery') {
                        const newPass = document.getElementById('auth-new-password')?.value || '';
                        if (!newPass || newPass.length < 8 || newPass.length > 128) {
                            if (msgEl) msgEl.innerText = "Mật khẩu mới phải từ 8 đến 128 ký tự.";
                            return;
                        }
                    }

                    let captchaResponse;
                    try {
                        captchaResponse = await app.captcha.request();
                    } catch (err) {
                        if (err && err.message === "CAPTCHA_CANCELLED") return;
                        return app.ui.showAlert("Lỗi xác thực Captcha.");
                    }

                    if (btn) {
                        btn.disabled = true;
                        btn.innerHTML = `<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...`;
                    }
                    try {
                        if (app.auth.mode === 'login') {
                            const { data, error } = await window.sb.auth.signInWithPassword({ email, password, options: { captchaToken: captchaResponse } });
                            if (error) {
                                if (error.message.includes('Email not confirmed') || error.message.includes('not confirmed')) {
                                    app.auth.showVerificationModal(email);
                                    btn.disabled = false;
                                    btn.innerHTML = originalHTML;
                                    return;
                                }
                                throw error;
                            }
                            if (data.user && !data.user.email_confirmed_at) {
                                app.auth.showVerificationModal(data.user.email);
                                btn.disabled = false;
                                btn.innerHTML = originalHTML;
                                return;
                            }
                            if (data.user) {
                                const { data: profile } = await window.sb.from('profiles').select('ban_status').eq('id', data.user.id).single();
                                if (profile && profile.ban_status) {
                                    let banInfo = typeof profile.ban_status === 'string' ? JSON.parse(profile.ban_status) : profile.ban_status;
                                    if (banInfo.banned) {
                                        await window.sb.auth.signOut();
                                        app.ui.showAlert(`<b>ĐĂNG NHẬP THẤT BẠI</b><br>Tài khoản của bạn đã bị cấm với lý do: <b>${banInfo.reason || 'Không rõ'}</b>`);
                                        btn.disabled = false;
                                        btn.innerHTML = originalHTML;
                                        return;
                                    }
                                }
                            }
                            await app.setUser(data.user);
                            if (app.twofa && app.twofa.verifyAfterLogin) {
                                const tfaOk = await app.twofa.verifyAfterLogin(data.user.id);
                                if (!tfaOk) {
                                    btn.disabled = false;
                                    btn.innerHTML = originalHTML;
                                    return;
                                }
                            }
                            app.ui.showAlert("Đăng nhập thành công!", () => { window.location.reload(); });
                        } else if (app.auth.mode === 'register') {
                            const agreeCheckbox = document.getElementById('auth-agree-terms');
                            if (agreeCheckbox && !agreeCheckbox.checked) {
                                throw new Error("Vui lòng tích chọn đồng ý với Chính sách VNBUSARCHIVE và cam kết sẽ tuân thủ.");
                            }
                            const username = document.getElementById('auth-username').value.trim();
                            if (!username) throw new Error("Vui lòng nhập tên hiển thị.");
                            if (!app.utils.isValidUsername(username)) throw new Error("Tên hiển thị từ 3 đến 20 ký tự, chỉ gồm chữ cái, số và dấu cách (không chứa ký tự đặc biệt, kí hiệu hay emoji).");
                            const lowerName = username.toLowerCase();
                            if (lowerName === 'người dùng bị cấm' || lowerName === 'nguoi dung bi cam' || lowerName.includes('bị cấm') || lowerName.includes('bi cam')) {
                                throw new Error("Tên hiển thị này thuộc danh sách hạn chế. Vui lòng chọn tên khác!");
                            }
                            const { data: existingUser } = await window.sb.from('profiles')
                                .select('username')
                                .ilike('username', username)
                                .maybeSingle();
                            if (existingUser) {
                                throw new Error("Tên hiển thị này đã tồn tại (không phân biệt viết hoa/thường). Vui lòng chọn tên khác!");
                            }
                            const { data, error } = await window.sb.auth.signUp({
                                email,
                                password,
                                options: { captchaToken: captchaResponse, data: { username: username } }
                            });
                            if (error) throw error;
                            app.ui.showAlert(
                                `<div class="text-left mt-1">
                                    <p class="text-sm text-foreground mb-3">Tạo tài khoản thành công! Vui lòng kiểm tra email <b>${email}</b> để xác thực.</p>
                                    <div class="bg-amber-50 border border-amber-200 rounded-md p-3">
                                        <p class="text-xs text-amber-800 font-medium leading-relaxed">
                                            <i class="fa-solid fa-envelope-circle-check mr-1 text-amber-600 text-sm"></i>
                                            <b>Lưu ý quan trọng:</b> Nếu không thấy thư trong hộp thư chính, vui lòng kiểm tra mục <b>Spam (Thư rác)</b> hoặc <b>Quảng cáo</b>.
                                        </p>
                                    </div>
                                </div>`,
                                () => { app.auth.mode = 'login'; },
                                null,
                                { title: "Xác thực tài khoản", btnOkText: "Đã hiểu" }
                            );
                            if (data.session) await app.setUser(data.user);
                        } else if (app.auth.mode === 'forgot') {
    const { error } = await window.sb.auth.resetPasswordForEmail(email, {
        captchaToken: captchaResponse,
        redirectTo: window.location.origin + '/auth'
    });
    if (error) throw error;
    app.ui.showAlert(
        `<div class="text-left mt-1">
            <p class="text-sm text-foreground mb-3">Link đăng nhập không mật khẩu đã được gửi đến <b>${email}</b>.</p>
            <div class="bg-blue-50 border border-blue-200 rounded-md p-3">
                <p class="text-xs text-blue-800 font-medium leading-relaxed">
                    <i class="fa-solid fa-circle-exclamation mr-1 text-blue-600 text-sm"></i>
                    <b>Lưu ý:</b> Kiểm tra thêm mục <b>Spam (Thư rác)</b> nếu chưa thấy email.
                </p>
            </div>
        </div>`,
        () => { app.auth.mode = 'login'; },
        null,
        { title: "Kiểm tra hộp thư", btnOkText: "Trở lại đăng nhập" }
    );
} else if (app.auth.mode === 'recovery') {
    const newPass = document.getElementById('auth-new-password').value;
    if (!newPass || newPass.length < 6) throw new Error("Mật khẩu phải từ 6 ký tự trở lên.");
    const { error } = await window.sb.auth.updateUser({ password: newPass });
    if (error) throw error;
    app.ui.showAlert("Đổi mật khẩu thành công! Bạn đã tự động đăng nhập vào hệ thống.", () => {
        window.location.hash = '';
        app.utils.navigate('/');
    });
}
                    } catch (err) {
                        let errorMsg = String(err?.message || err?.error || 'Đã xảy ra lỗi. Vui lòng thử lại.');
                        if (errorMsg === 'Invalid login credentials') errorMsg = 'Sai email/tên hiển thị hoặc mật khẩu.';
                        if (errorMsg === 'User already registered') errorMsg = 'Email này đã được đăng ký.';
                        if (errorMsg.includes('Password should be at least')) errorMsg = 'Mật khẩu phải từ 8 ký tự trở lên.';
                        if (msgEl) msgEl.innerText = errorMsg;
                        if (window.turnstile) {
                            app.utils.resetTurnstile('#auth .cf-turnstile');
                        }
                    } finally {
                        if (btn) {
                            btn.disabled = false;
                            btn.innerHTML = originalHTML;
                        }
                    }
                },
                check: () => {
                    app.utils.navigate('/auth');
                },
                close: () => {
                    return;
                },
                logout: async () => {
                    app.ui.showAlert(
                        "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?",
                        async () => {
                            try {
                                await window.sb.auth.signOut({ scope: 'local' }); sessionStorage.removeItem('VNBA_SESS_AUTH');
                                await app.setUser(null);
                                app.ui.toggleUserMenu(false);
                                app.ui.showAlert("Đã đăng xuất thành công!", () => {
                                    window.location.reload();
                                });
                            } catch (err) {
                                console.error("Lỗi đăng xuất:", err);
                                app.ui.showAlert("Có lỗi xảy ra khi đăng xuất.");
                            }
                        },
                        () => {},
                        { btnOkText: "Đăng xuất", btnCancelText: "Đóng", title: "Xác nhận" }
                    );
                },
                logoutAll: async () => {
                    app.ui.showAlert(
                        "<b>CẢNH BÁO:</b> Bạn sẽ bị đăng xuất khỏi <b>TẤT CẢ</b> thiết bị và trình duyệt hiện tại. Bạn có chắc chắn muốn thực hiện?",
                        async () => {
                            try {
                                const okBtn = document.getElementById('custom-alert-ok-btn');
                                if(okBtn) { okBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>'; okBtn.disabled = true; }
                                const { error } = await window.sb.auth.signOut({ scope: 'global' });
                                if (error) throw error;
                                localStorage.clear();
                                await app.setUser(null);
                                app.ui.showAlert(
                                    `<div class="text-left">
                                        <p class="text-sm font-bold text-green-600 mb-2"><i class="fa-solid fa-check-circle mr-1"></i> Lệnh đăng xuất đã được gửi!</p>
                                        <p class="text-xs text-foreground">Hệ thống đang tiến hành hủy các phiên làm việc cũ.</p>
                                        <p class="text-[10px] text-amber-600 font-bold mt-2"><i class="fa-solid fa-clock mr-1"></i> Lưu ý: Có thể mất từ 1-5 phút để tất cả các thiết bị khác bị thoát hoàn toàn.</p>
                                    </div>`,
                                    () => { window.location.reload(); }
                                );
                            } catch (err) {
                                console.error("Logout All Error:", err);
                                app.ui.showAlert("Lỗi hệ thống: " + err.message);
                            }
                        },
                        () => {},
                        { btnOkText: "Xác nhận Đăng xuất tất cả", btnCancelText: "Hủy bỏ", title: "Bảo mật tài khoản", countdown: true }
                    );
                },
changePassword: async () => {
    const newPass = document.getElementById('set-cp-new').value;
    const newPass2 = document.getElementById('set-cp-new2').value;
    const otpBox = document.getElementById('set-cp-otp-box');
    const otpInput = document.getElementById('set-cp-otp');
    const btn = document.getElementById('set-cp-btn');
    
    if (!newPass || newPass.length < 8) return app.ui.showAlert("Mật khẩu mới phải từ 8 ký tự trở lên.");
    if (newPass !== newPass2) return app.ui.showAlert("Hai mật khẩu không khớp nhau.");
    
    const { data: sessionData } = await window.sb.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) return app.ui.showAlert("Không tìm thấy phiên đăng nhập.");

    // Nếu tài khoản đã bật 2FA, dùng luôn popup 6 ô 2FA thay vì gửi OTP qua email
    if (otpBox.classList.contains('hidden') && app.twofa && app.twofa.fetchStatus) {
        const st = await app.twofa.fetchStatus();
        if (st && st.success && st.enabled) {
            app.twofa.openModal({
                title: 'Xác nhận đổi mật khẩu',
                desc: 'Nhập mã 6 số từ ứng dụng xác thực.',
                allowBackup: true,
                onSubmit: async (code) => {
                    const res = await app.twofa._api({ action: 'change_password', code, new_password: newPass });
                    if (!res || !res.success) return { ok: false, error: res?.error || 'Mã 2FA không đúng.' };
                    document.getElementById('set-cp-new').value = '';
                    document.getElementById('set-cp-new2').value = '';
                    app.toast.show('success', 'Thành công', 'Đã đổi mật khẩu.');
                    return { ok: true };
                }
            });
            return;
        }
    }

    if (otpBox.classList.contains('hidden')) {
        try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
        
        btn.disabled = true;
        btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi...';
        try {
            const res = await fetch('/api/auth/request-password-otp', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Không thể gửi OTP");
            
            otpBox.classList.remove('hidden');
            btn.innerText = 'Xác nhận đổi mật khẩu';
            app.ui.showAlert("Mã OTP 6 số đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư (cả mục Spam) và nhập mã để xác nhận.");
        } catch (e) {
            app.ui.showAlert("Lỗi: " + e.message);
        } finally {
            btn.disabled = false;
        }
    } else {
        const otp = otpInput.value.trim();
        if (!otp || otp.length !== 6) return app.ui.showAlert("Vui lòng nhập đủ mã OTP 6 số.");
        
        btn.disabled = true;
        btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
        try {
            const res = await fetch('/api/auth/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ password: newPass, otp: otp })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Cập nhật thất bại");
            
            app.toast.show('success', 'Thành công', 'Đã đổi mật khẩu thành công!');
            document.getElementById('set-cp-new').value = '';
            document.getElementById('set-cp-new2').value = '';
            otpInput.value = '';
            otpBox.classList.add('hidden');
            btn.innerText = 'Tiếp tục';
        } catch (e) {
            app.ui.showAlert("Lỗi: " + e.message);
        } finally {
            btn.disabled = false;
        }
    }
},
                changeEmail: async (btn) => {
                    if (!app.user) return;
                    const newEmail = document.getElementById('set-ce-new').value.trim();
                    const password = document.getElementById('set-ce-password').value;
                    if (!newEmail) return app.ui.showAlert("Vui lòng nhập địa chỉ email mới.");
                    if (!password) return app.ui.showAlert("Vui lòng nhập mật khẩu hiện tại để xác nhận.");
                    if (newEmail === app.user.email) return app.ui.showAlert("Email mới không được trùng với email hiện tại.");
                    const emailRegex = /^[^\s@<>"'\\]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
                    if (!emailRegex.test(newEmail)) return app.ui.showAlert("Định dạng email không hợp lệ.");
                    let captchaResponse;
                    try { captchaResponse = await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                    const originalText = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                    btn.disabled = true;
                    try {
                        const currentEmail = app.user.email;
                        const { error: signInError } = await window.sb.auth.signInWithPassword({ email: currentEmail, password: password, options: { captchaToken: captchaResponse } });
                        if (signInError) {
                            throw new Error("Mật khẩu hiện tại không đúng.");
                        }
                        const { error: updateError } = await window.sb.auth.updateUser({ email: newEmail });
                        if (updateError) {
                            throw updateError;
                        }
                        app.ui.showAlert(
                            `<div class="text-left mt-1">
                                <p class="text-sm text-foreground mb-3">Vui lòng kiểm tra hộp thư của <b>${app.utils.escapeHtml(newEmail)}</b> và bấm vào link xác nhận.</p>
                                <div class="bg-amber-50 border border-amber-200 rounded-md p-3">
                                    <p class="text-xs text-amber-800 font-medium leading-relaxed">
                                        <i class="fa-solid fa-envelope-open-text mr-1 text-amber-600 text-sm"></i>
                                        <b>Lưu ý:</b> Kiểm tra thêm mục <b>Spam (Thư rác)</b> nếu chưa thấy email.
                                    </p>
                                </div>
                            </div>`,
                            () => {
                                document.getElementById('set-ce-new').value = '';
                                document.getElementById('set-ce-password').value = '';
                            },
                            null,
                            { title: "Yêu cầu đổi Email thành công", btnOkText: "Đã hiểu" }
                        );
                    } catch (err) {
                        let msg = err.message;
                        if (msg.includes('already registered')) msg = "Email này đã được sử dụng bởi một tài khoản khác.";
                        if (msg.includes('rate limit')) msg = "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.";
                        app.ui.showAlert("Lỗi: " + msg);
                    } finally {
                        btn.innerHTML = originalText;
                        btn.disabled = false;
                    }
                },
                updateAvatar: () => {
                    if (!app.user) return;
                    const oldInput = document.getElementById('vnb-avatar-file-input');
                    if (oldInput) oldInput.remove();
                    const fileInput = document.createElement('input');
                    fileInput.id = 'vnb-avatar-file-input';
                    fileInput.type = 'file';
                    fileInput.className = 'hidden';
                    fileInput.accept = 'image/jpeg, image/png, image/webp, image/heic, image/heif, .heic, .heif';
                    document.body.appendChild(fileInput);
                    const cleanup = () => { setTimeout(() => fileInput.remove(), 100); };
                    fileInput.addEventListener('cancel', cleanup);
                    fileInput.onchange = async (e) => {
                        let file = e.target.files && e.target.files[0];
                        cleanup();
                        if (!file) return;
                        const isHeic = /\.(heic|heif)$/i.test(file.name) || file.type === 'image/heic' || file.type === 'image/heif';
                        if (isHeic) {
                            try {
                                const progToast = app.toast.createProgress('Đang xử lý ảnh HEIF/HEIC...');
                                if (progToast) progToast.update(50, 'Đang giải mã HEIF/HEIC...', 'Đang chuyển đổi ảnh đại diện...');
                                file = await app.utils.decodeHeic(file);
                                if (progToast && progToast.remove) progToast.remove();
                            } catch (err) {
                                console.warn("Lỗi chuyển đổi avatar HEIF/HEIC:", err);
                            }
                        }
                        app.crop.open('avatar', file);
                    };
                    fileInput.click();
                },
                uploadAvatarBlob: async (blob) => {
                    const updateAvatarBtn = document.getElementById('set-update-avatar-btn');
                    const btnOriginalText = updateAvatarBtn ? updateAvatarBtn.innerHTML : '';
                    if (updateAvatarBtn) {
                        updateAvatarBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang upload...';
                        updateAvatarBtn.disabled = true;
                        updateAvatarBtn.classList.add('opacity-50', 'cursor-not-allowed');
                    }
                    let captchaResponse;
                    try { captchaResponse = await app.captcha.request(); } catch (err) {
                        if (err && err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha.");
                        if (updateAvatarBtn) { updateAvatarBtn.innerHTML = btnOriginalText || '<i class="fa-solid fa-upload mr-1"></i> Tải ảnh lên'; updateAvatarBtn.disabled = false; updateAvatarBtn.classList.remove('opacity-50', 'cursor-not-allowed'); }
                        return;
                    }
                    try {
                        const mime = (blob && blob.type) ? blob.type.toLowerCase() : 'image/webp';
                        const ext = mime === 'image/png' ? 'png' : (mime === 'image/jpeg' || mime === 'image/jpg' ? 'jpg' : 'webp');
                        const avatarData = new FormData();
                        avatarData.append('file', blob, `avatar_${Date.now()}.${ext}`);
                        avatarData.append('userId', app.user.id);
                        avatarData.append('isAvatar', 'true');
                        avatarData.append('captchaToken', captchaResponse);
                        avatarData.append('fileExtension', ext);
                        const token = (app.utils && app.utils.getValidToken) ? await app.utils.getValidToken(false) : (await window.sb.auth.getSession()).data?.session?.access_token;
                        if (!token) throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
                        const res = await fetch('/api/upload', {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${token}`
                            },
                            body: avatarData
                        });
                        const data = await res.json().catch(() => ({ success: false, error: `Lỗi máy chủ (HTTP ${res.status})` }));
                        if (res.ok && data.success) {
                            if (data.url) {
                                try {
                                    await app.utils.verifyImageLoaded(data.url, 3);
                                } catch (verifyErr) {
                                    console.warn('Backend đã lưu thành công, nhưng CDN đang chậm:', verifyErr);
                                }
                            }
                            app.user.user_metadata = app.user.user_metadata || {};
                            app.user.user_metadata.avatar_url = data.url;
                            app.lastLoadedUsername = null;
                            const proxiedUrl = app.utils.getProxiedUrl(data.url, 'avatar.jpg', 'avatar');
                            const avatarImg = document.getElementById('acc-avatar-img');
                            const avatarIcon = document.getElementById('acc-avatar-icon');
                            if (avatarImg && avatarIcon) {
                                avatarImg.src = proxiedUrl;
                                avatarImg.classList.remove('hidden');
                                avatarIcon.classList.add('hidden');
                            }
                            const hImg = document.getElementById('nav-user-avatar');
                            if (hImg) {
                                hImg.src = proxiedUrl;
                                hImg.classList.remove('hidden');
                            }
                            const hIcon = document.getElementById('nav-user-icon-wrapper');
                            if (hIcon) hIcon.classList.add('hidden');
                            const setAvatarImg = document.getElementById('set-avatar-img');
                            if (setAvatarImg) setAvatarImg.src = proxiedUrl;
                            app.toast.show('success', 'Thành công', 'Cập nhật ảnh đại diện thành công!');
                        } else {
                            throw new Error(data.error || 'Lỗi upload');
                        }
                    } catch (error) {
                        console.error('Avatar update error:', error);
                        app.ui.showAlert('Cập nhật thất bại: ' + (error?.message || 'Không rõ lỗi'));
                    } finally {
                        if (updateAvatarBtn) {
                            updateAvatarBtn.innerHTML = btnOriginalText || '<i class="fa-solid fa-upload mr-1"></i> Tải ảnh lên';
                            updateAvatarBtn.disabled = false;
                            updateAvatarBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                        }
                    }
                },
                resetAvatar: async () => {
                    if (!app.user) return;
                    try {
                        const { data: profile } = await window.sb.from('profiles').select('avatar_url').eq('id', app.user.id).single();
                        const oldAvatar = profile?.avatar_url || app.user?.user_metadata?.avatar_url;
                        if (oldAvatar && oldAvatar.includes('vnbusarchive')) {
                            try {
                                const { data: { session } } = await window.sb.auth.getSession();
                                if (session) {
                                    await fetch('/api/delete-image', {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'Authorization': `Bearer ${session.access_token}`
                                        },
                                        body: JSON.stringify({ imageUrl: oldAvatar })
                                    });
                                }
                            } catch (delErr) {
                                console.warn('Lỗi khi xóa ảnh avatar cũ khỏi CDN:', delErr);
                            }
                        }
                        const { error } = await window.sb.from('profiles').update({ avatar_url: null }).eq('id', app.user.id);
                        if (error) throw error;
                        window.sb.auth.updateUser({ data: { avatar_url: null } }).catch(() => {});
                        if (app.user.user_metadata) app.user.user_metadata.avatar_url = null;
                        app.ui.showAlert("Đã reset Avatar về mặc định!");
                        const hImg = document.getElementById('nav-user-avatar');
                        if (hImg) hImg.classList.add('hidden');
                        const hIcon = document.getElementById('nav-user-icon-wrapper');
                        if (hIcon) hIcon.classList.remove('hidden');
                        app.views.loadAccount();
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                    }
                },
                changeUsername: async () => {
                    if (!app.user) return;
                    const newName = document.getElementById('set-new-username').value.trim();
                    if (!newName) return app.ui.showAlert("Vui lòng nhập Tên hiển thị mới.");
                    if (app.username && newName === app.username) return app.ui.showAlert("Tên hiển thị mới đang trùng với tên hiện tại của bạn.");
                    if (!app.utils.isValidUsername(newName)) return app.ui.showAlert("Tên hiển thị từ 3 đến 20 ký tự, chỉ gồm chữ cái, số và dấu cách (không chứa ký tự đặc biệt, kí hiệu hay emoji).");
                    const lowerNewName = newName.toLowerCase();
                    if (lowerNewName === 'người dùng bị cấm' || lowerNewName === 'nguoi dung bi cam' || lowerNewName.includes('bị cấm') || lowerNewName.includes('bi cam')) {
                        return app.ui.showAlert("Tên hiển thị này thuộc danh sách hạn chế. Vui lòng chọn tên khác!");
                    }
                    const { data: existingUser } = await window.sb.from('profiles')
                        .select('username')
                        .ilike('username', newName)
                        .neq('id', app.user.id)
                        .maybeSingle();
                    if (existingUser) {
                        return app.ui.showAlert("Tên hiển thị này đã có người sử dụng (không phân biệt viết hoa/thường). Vui lòng chọn tên khác!");
                    }
                    app.ui.showAlert(
                        "Cảnh báo: Đổi tên hiển thị sẽ không làm thay đổi dấu bản quyền trên các ảnh đã duyệt trước đó. Bạn có chắc chắn muốn tiếp tục?",
                        async () => {
                            try {
                                try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                                const { error: dbError } = await window.sb.from('profiles').update({ username: newName }).eq('id', app.user.id);
                                if (dbError) {
                                    if (dbError.code === '23505') throw new Error("Tên này đã có người sử dụng!");
                                    throw dbError;
                                }
                                app.username = newName; 
                                app.toast.show('success', 'Thành công', 'Đổi Tên hiển thị thành công!');
                                const usernameInput = document.getElementById('set-new-username');
                                if (usernameInput) usernameInput.value = newName;
                                const navUsernameEl = document.getElementById('nav-username');
                                if (navUsernameEl) navUsernameEl.innerText = newName;
                                app.views.loadAccount();
                            } catch (err) {
                                app.ui.showAlert("Lỗi: " + err.message);
                            }
                        },
                        () => {
                            console.log("Đã hủy đổi tên hiển thị");
                        },
                        {
                            btnOkText: "Vẫn đổi",
                            btnCancelText: "Hủy bỏ",
                            title: "Cảnh báo"
                        }
                    );
                },
                updateContactInfo: async () => {
                    if (!app.user) return;
                    const contactEmail = document.getElementById('set-contact-email').value.trim();
                    if (contactEmail) {
                        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                        if (!emailRegex.test(contactEmail) || contactEmail.length > 200) {
                            return app.ui.showAlert("Email không hợp lệ. Vui lòng kiểm tra lại định dạng email.");
                        }
                    }
                    
                    app.ui.showAlert(
                        contactEmail 
                            ? "Bạn có chắc chắn muốn lưu email liên hệ này? Thông tin này sẽ được công khai trên hồ sơ của bạn. Khuyến cáo không nên sử dụng email chính."
                            : "Bạn có chắc chắn muốn xóa email liên hệ? Nút liên hệ sẽ bị ẩn khỏi hồ sơ của bạn.",
                        async () => {
                            try {
                                try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                                
                                const { data: currentProfile, error: fetchError } = await window.sb.from('profiles').select('preferences').eq('id', app.user.id).single();
                                if (fetchError) throw fetchError;

                                const currentPreferences = currentProfile.preferences || {};
                                currentPreferences.contact_email = contactEmail;
                                
                                const { error: dbError } = await window.sb.from('profiles').update({ preferences: currentPreferences }).eq('id', app.user.id);
                                if (dbError) throw dbError;
                                
                                app.toast.show('success', 'Thành công', contactEmail ? 'Cập nhật thông tin liên hệ thành công!' : 'Đã xóa thông tin liên hệ!');
                                app.views.loadAccount();
                            } catch (err) {
                                app.ui.showAlert("Lỗi: " + err.message);
                            }
                        },
                        () => {},
                        { title: "Xác nhận", btnCancelText: "Hủy bỏ" }
                    );
                },
                showUUID: () => {
                    if (!app.user) return;
                    const uuidForm = document.getElementById('show-uuid-form');
                    if (!uuidForm.classList.contains('hidden')) {
                        uuidForm.classList.add('hidden');
                        return;
                    }
                    app.ui.showAlert(
                        "CẢNH BÁO BẢO MẬT: Mã User ID dùng để Admin tra cứu tài khoản của bạn.<br><br><b class='text-red-600'>Vui lòng CHỈ chia sẻ User ID trên các kênh hỗ trợ chính thức của VNBUSARCHIVE. Tuyệt đối không gửi cho người lạ!</b>",
                        () => {
                            uuidForm.classList.remove('hidden');
                            document.getElementById('user-uuid-input').value = app.user.id;
                        },
                        () => {
                            uuidForm.classList.add('hidden');
                        },
                        {
                            countdown: true,
                            btnOkText: "Tôi đã hiểu",
                            btnCancelText: "Hủy bỏ",
                            title: "Xác nhận hiển thị UUID"
                        }
                    );
                },
                updateUUIDBox: () => {
                    const uuidBox = document.getElementById('contact-uuid-box');
                    const uuidInput = document.getElementById('contact-uuid-input');
                    if (uuidBox && uuidInput) {
                        if (app.user) {
                            uuidBox.classList.remove('hidden');
                            uuidInput.value = app.user.id;
                        } else {
                            uuidBox.classList.add('hidden');
                            uuidInput.value = '';
                        }
                    }
                },
                copyUUID: () => {
                    const uuidInput = document.getElementById('contact-uuid-input') || document.getElementById('set-uuid-input');
                    const copyBtn = document.getElementById('contact-copy-uuid') || document.getElementById('set-copy-uuid');
                    if (!uuidInput || !uuidInput.value) return;
                    navigator.clipboard.writeText(uuidInput.value).then(() => {
                        const originalHTML = copyBtn.innerHTML;
                        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã chép';
                        copyBtn.classList.replace('bg-black', 'bg-green-600');
                        copyBtn.classList.replace('hover:bg-gray-800', 'hover:bg-green-700');
                        setTimeout(() => {
                            copyBtn.innerHTML = originalHTML;
                            copyBtn.classList.replace('bg-green-600', 'bg-black');
                            copyBtn.classList.replace('hover:bg-green-700', 'hover:bg-gray-800');
                        }, 2000);
                    }).catch(() => {
                        app.ui.showAlert("Trình duyệt không hỗ trợ sao chép tự động. Vui lòng sao chép thủ công.");
                        uuidInput.select();
                    });
                }
            },

    user: null,

    username: 'Guest',

    role: 'user',

    twofa: {
                _statusCache: null,
                _storageKey: (uid) => `vnb_2fa_tok_${uid || ''}`,
                getStoredToken: (uid) => {
                    try { return localStorage.getItem(app.twofa._storageKey(uid)) || ''; } catch { return ''; }
                },
                setStoredToken: (uid, tok) => {
                    try { if (uid && tok) localStorage.setItem(app.twofa._storageKey(uid), tok); } catch {}
                },
                clearStoredToken: (uid) => {
                    try { if (uid) localStorage.removeItem(app.twofa._storageKey(uid)); } catch {}
                },
                _api: async (payload = {}) => {
                    const token = (app.utils && app.utils.getValidToken)
                        ? await app.utils.getValidToken(false)
                        : (await window.sb.auth.getSession()).data?.session?.access_token;
                    if (!token) return { success: false, error: 'Phiên đăng nhập không hợp lệ.' };
                    const uid = app.user?.id || '';
                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    };
                    const stored = app.twofa.getStoredToken(uid);
                    if (stored) headers['X-2FA-Token'] = stored;
                    const res = await fetch('/api/auth/2fa', {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(payload)
                    });
                    return await res.json().catch(() => ({ success: false, error: `Lỗi máy chủ (HTTP ${res.status})` }));
                },
                fetchStatus: async () => {
                    if (!app.user) return null;
                    try {
                        const data = await app.twofa._api({ action: 'status' });
                        if (data && data.success) app.twofa._statusCache = data;
                        return data;
                    } catch {
                        return null;
                    }
                },
                loadSettingsUI: async () => {
                    const bodyEl = document.getElementById('set-2fa-body');
                    const badgeEl = document.getElementById('set-2fa-status-badge');
                    const adminNotice = document.getElementById('set-2fa-admin-notice');
                    if (!bodyEl) return;
                    bodyEl.innerHTML = '<p class="text-xs text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang kiểm tra...</p>';
                    const st = await app.twofa.fetchStatus();
                    if (!st || !st.success) {
                        bodyEl.innerHTML = `<p class="text-xs text-red-500">${app.utils.escapeHtml(st?.error || 'Không thể tải trạng thái 2FA.')}</p>`;
                        return;
                    }
                    if (adminNotice) {
                        adminNotice.classList.toggle('hidden', !(st.required_for_role && !st.enabled));
                    }
                    if (badgeEl) {
                        badgeEl.classList.remove('hidden');
                        if (st.enabled) {
                            badgeEl.innerText = 'Đang bật';
                            badgeEl.style.cssText = 'background-color: var(--tone-green-soft); border-color: var(--tone-green-border); color: var(--tone-green-text);';
                        } else {
                            badgeEl.innerText = 'Chưa bật';
                            badgeEl.style.cssText = 'background-color: var(--muted); border-color: var(--border); color: var(--muted-foreground);';
                        }
                    }
                    if (st.enabled) {
                        const rem = Number.isFinite(Number(st.backup_remaining)) ? Number(st.backup_remaining) : 0;
                        bodyEl.innerHTML = `
                            <div class="flex items-center justify-between gap-3 p-3 rounded-md border border-border bg-card mb-3 text-xs">
                                <span class="text-muted-foreground">Mã dự phòng còn lại</span>
                                <span class="font-semibold font-mono text-foreground tabular-nums">${rem}/6</span>
                            </div>
                            <div class="flex flex-col sm:flex-row gap-1">
                                <button type="button" onclick="app.twofa.rotateBackupCodes()" class="flex-1 bg-card hover:bg-accent border border-border text-foreground px-4 py-2.5 text-xs font-medium rounded-md transition-colors">
                                    <i class="fa-solid fa-rotate mr-1.5"></i>Tạo lại mã dự phòng
                                </button>
                                <button type="button" onclick="app.twofa.disable()" class="flex-1 bg-card hover:bg-red-50 border border-red-300 text-red-600 px-4 py-2.5 text-xs font-medium rounded-md transition-colors">
                                    <i class="fa-solid fa-trash-can mr-1.5"></i>Xóa 2FA
                                </button>
                            </div>
                        `;
                    } else {
                        bodyEl.innerHTML = `
                            <button type="button" onclick="app.twofa.startSetup(this)" class="w-full bg-black text-white px-4 py-2.5 text-xs font-medium rounded-md transition-colors">
                                <i class="fa-solid fa-qrcode mr-1.5"></i>Thiết lập 2FA
                            </button>
                        `;
                    }
                },
                startSetup: async (btn) => {
                    const bodyEl = document.getElementById('set-2fa-body');
                    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>'; }
                    const res = await app.twofa._api({ action: 'setup' });
                    if (!res || !res.success) {
                        app.ui.showAlert(res?.error || 'Không thể khởi tạo 2FA.');
                        app.twofa.loadSettingsUI();
                        return;
                    }
                    if (!bodyEl) return;
                    const safeSecret = app.utils.escapeHtml(res.secret);
                    bodyEl.innerHTML = `
                        <div class="space-y-3 pt-2 border-t border-border">
                            <div class="flex flex-col sm:flex-row items-center gap-4">
                                <div id="set-2fa-qr" class="p-2.5 rounded-lg bg-white border border-border shrink-0"></div>
                                <div class="w-full space-y-2.5 min-w-0">
                                    <div>
                                        <p class="text-xs font-medium text-muted-foreground mb-1">Khóa thiết lập</p>
                                        <button type="button" onclick="navigator.clipboard && navigator.clipboard.writeText('${safeSecret}'); app.toast && app.toast.show('success', 'Đã sao chép', 'Đã sao chép khóa 2FA.');" class="w-full text-left font-mono text-xs font-semibold text-foreground bg-muted border border-border px-3 py-2 rounded-md hover:bg-accent transition-colors break-all flex items-center justify-between gap-2">
                                            <span>${safeSecret}</span>
                                            <i class="fa-regular fa-copy text-muted-foreground shrink-0"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="flex gap-1">
                                <button type="button" onclick="app.twofa.loadSettingsUI()" class="flex-1 bg-card border border-border text-foreground px-4 py-2.5 text-xs font-medium rounded-md hover:bg-accent">Hủy</button>
                                <button type="button" onclick="app.twofa.confirmEnable()" class="flex-1 bg-black text-white px-4 py-2.5 text-xs font-medium rounded-md">Nhập mã kích hoạt</button>
                            </div>
                        </div>
                    `;
                    const qrContainer = document.getElementById('set-2fa-qr');
                    if (qrContainer && typeof QRCode !== 'undefined') {
                        new QRCode(qrContainer, {
                            text: res.otpauth_uri,
                            width: 152,
                            height: 152,
                            colorDark: '#000000',
                            colorLight: '#ffffff',
                            correctLevel: QRCode.CorrectLevel.M
                        });
                    }
                },
                _downloadBackupCodesTxt: (codes) => {
                    const userLabel = app.username || app.user?.email || 'account';
                    const content = [
                        'VNBUSARCHIVE - 2FA BACKUP CODES',
                        `Account: ${userLabel}`,
                        `Created: ${new Date().toLocaleString('vi-VN')}`,
                        '',
                        ...codes,
                        '',
                        'Luu y: Luu tep nay o noi an toan. Moi ma du phong chi su dung 1 lan.'
                    ].join('\n');
                    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'vnbusarchive-2fa-backup-codes.txt';
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 100);
                },
                _showBackupCodesModal: (codes, title, onClose) => {
                    app.twofa._lastBackupCodes = codes;
                    const plainList = codes.join('\n');
                    const safeCopy = app.utils.escapeJsAttr(plainList);
                    const codesHtml = `
                        <div class="mt-3 p-3 rounded-lg bg-muted border border-border font-mono text-xs font-bold grid grid-cols-2 gap-1.5 text-foreground">${codes.map(c => `<div>${app.utils.escapeHtml(c)}</div>`).join('')}</div>
                        <div class="mt-2.5 flex gap-1">
                            <button type="button" onclick="navigator.clipboard && navigator.clipboard.writeText('${safeCopy}'); app.toast && app.toast.show('success', 'Đã sao chép', 'Đã sao chép mã dự phòng.');" class="flex-1 bg-card border border-border text-foreground hover:bg-accent px-3 py-2 text-xs font-medium rounded-md transition-colors">
                                <i class="fa-regular fa-copy mr-1.5"></i>Sao chép
                            </button>
                            <button type="button" onclick="app.twofa._downloadBackupCodesTxt(app.twofa._lastBackupCodes || [])" class="flex-1 bg-card border border-border text-foreground hover:bg-accent px-3 py-2 text-xs font-medium rounded-md transition-colors">
                                <i class="fa-solid fa-download mr-1.5"></i>Tải .txt
                            </button>
                        </div>
                        <p class="mt-2.5 text-[11px] text-muted-foreground leading-relaxed text-left">Mã dự phòng chỉ hiển thị 1 lần duy nhất. Hãy lưu ở nơi an toàn; nếu làm mất bạn sẽ cần tạo lại bộ mã mới.</p>
                    `;
                    app.ui.showAlert(
                        `<div>${codesHtml}</div>`,
                        () => {
                            app.twofa._lastBackupCodes = null;
                            if (typeof onClose === 'function') onClose();
                        },
                        null,
                        { title: title || 'Mã dự phòng 2FA', iconHtml: '<i class="fa-solid fa-key text-2xl text-foreground"></i>', btnOkText: 'Đóng' }
                    );
                },
                confirmEnable: () => {
                    app.twofa.openModal({
                        title: 'Kích hoạt 2FA',
                        desc: 'Nhập mã 6 số từ ứng dụng xác thực.',
                        allowBackup: false,
                        onSubmit: async (code) => {
                            const res = await app.twofa._api({ action: 'enable', code });
                            if (!res || !res.success) return { ok: false, error: res?.error || 'Mã xác thực không đúng.' };
                            if (app.user && res.verify_token) {
                                app.twofa.setStoredToken(app.user.id, res.verify_token);
                            }
                            const onDone = () => {
                                app.twofa.loadSettingsUI();
                                if (window.location.pathname === '/admin' && app.admin && app.admin.loadTab) {
                                    app.admin.loadTab(app.adminTab || 'photos', true);
                                }
                            };
                            setTimeout(() => {
                                if (Array.isArray(res.backup_codes) && res.backup_codes.length > 0) {
                                    app.twofa._showBackupCodesModal(res.backup_codes, 'Đã bật 2FA', onDone);
                                } else {
                                    app.toast && app.toast.show('success', 'Thành công', 'Đã bật 2FA.');
                                    onDone();
                                }
                            }, 200);
                            return { ok: true };
                        }
                    });
                },
                _modalState: null,
                _modalBound: false,
                _bindModalInputs: () => {
                    if (app.twofa._modalBound) return;
                    app.twofa._modalBound = true;
                    const inputs = Array.from(document.querySelectorAll('#twofa-digits-wrap .twofa-digit'));
                    inputs.forEach((inp, idx) => {
                        inp.addEventListener('input', () => {
                            const digits = inp.value.replace(/\D/g, '');
                            if (digits.length > 1) {
                                digits.slice(0, 6).split('').forEach((d, i) => {
                                    if (inputs[i]) inputs[i].value = d;
                                });
                                const nextIdx = Math.min(5, digits.length);
                                inputs[nextIdx]?.focus();
                            } else {
                                inp.value = digits;
                                if (digits && idx < 5) inputs[idx + 1]?.focus();
                            }
                            if (inputs.every(el => /^\d$/.test(el.value))) {
                                app.twofa.submitModal();
                            }
                        });
                        inp.addEventListener('keydown', (e) => {
                            if (e.key === 'Backspace' && !inp.value && idx > 0) {
                                inputs[idx - 1].value = '';
                                inputs[idx - 1].focus();
                            } else if (e.key === 'ArrowLeft' && idx > 0) {
                                inputs[idx - 1].focus();
                            } else if (e.key === 'ArrowRight' && idx < 5) {
                                inputs[idx + 1].focus();
                            } else if (e.key === 'Enter') {
                                app.twofa.submitModal();
                            }
                        });
                        inp.addEventListener('paste', (e) => {
                            e.preventDefault();
                            const pasted = (e.clipboardData || window.clipboardData).getData('text') || '';
                            const digits = pasted.replace(/\D/g, '').slice(0, 6);
                            if (!digits) return;
                            digits.split('').forEach((d, i) => {
                                if (inputs[i]) inputs[i].value = d;
                            });
                            inputs[Math.min(5, digits.length - 1)]?.focus();
                            if (digits.length === 6) app.twofa.submitModal();
                        });
                    });
                    const backupInp = document.getElementById('twofa-backup-input');
                    if (backupInp) {
                        backupInp.addEventListener('keydown', (e) => {
                            if (e.key === 'Enter') app.twofa.submitModal();
                        });
                    }
                },
                openModal: (opts = {}) => {
                    app.twofa._bindModalInputs();
                    const modal = document.getElementById('twofa-modal');
                    const content = document.getElementById('twofa-content');
                    const titleEl = document.getElementById('twofa-modal-title');
                    const descEl = document.getElementById('twofa-modal-desc');
                    const errEl = document.getElementById('twofa-modal-error');
                    const digitsWrap = document.getElementById('twofa-digits-wrap');
                    const backupWrap = document.getElementById('twofa-backup-wrap');
                    const backupToggle = document.getElementById('twofa-toggle-backup-btn');
                    const altBtn = document.getElementById('twofa-alt-action-btn');
                    const submitBtn = document.getElementById('twofa-submit-btn');
                    if (!modal) return;

                    app.twofa._modalState = {
                        onSubmit: opts.onSubmit,
                        onCancel: opts.onCancel,
                        allowBackup: !!opts.allowBackup,
                        useBackup: false,
                        submitting: false
                    };
                    if (titleEl) titleEl.innerText = opts.title || 'Xác thực 2 bước';
                    if (descEl) descEl.innerText = opts.desc || 'Nhập mã 6 số từ ứng dụng xác thực.';
                    if (errEl) { errEl.innerText = ''; errEl.classList.add('hidden'); }
                    if (digitsWrap) digitsWrap.classList.remove('hidden');
                    if (backupWrap) backupWrap.classList.add('hidden');
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = opts.btnOkText || 'Xác nhận'; }

                    document.querySelectorAll('#twofa-digits-wrap .twofa-digit').forEach(el => { el.value = ''; });
                    const backupInp = document.getElementById('twofa-backup-input');
                    if (backupInp) backupInp.value = '';

                    if (backupToggle) {
                        backupToggle.innerText = 'Dùng mã dự phòng';
                        backupToggle.classList.toggle('hidden', !opts.allowBackup);
                    }
                    if (altBtn) {
                        if (opts.altLabel && typeof opts.onAlt === 'function') {
                            altBtn.innerText = opts.altLabel;
                            altBtn.onclick = () => opts.onAlt();
                            altBtn.classList.remove('hidden');
                        } else {
                            altBtn.classList.add('hidden');
                            altBtn.onclick = null;
                        }
                    }

                    modal.classList.remove('hidden');
                    if (content) {
                        content.classList.remove('modal-content-leave');
                        content.classList.add('modal-content-enter');
                    }
                    app.ui.lockScroll();
                    setTimeout(() => {
                        document.querySelector('#twofa-digits-wrap .twofa-digit')?.focus();
                    }, 120);
                },
                toggleBackupInput: () => {
                    const st = app.twofa._modalState;
                    if (!st || !st.allowBackup) return;
                    st.useBackup = !st.useBackup;
                    const digitsWrap = document.getElementById('twofa-digits-wrap');
                    const backupWrap = document.getElementById('twofa-backup-wrap');
                    const backupToggle = document.getElementById('twofa-toggle-backup-btn');
                    const errEl = document.getElementById('twofa-modal-error');
                    if (errEl) { errEl.innerText = ''; errEl.classList.add('hidden'); }
                    if (st.useBackup) {
                        digitsWrap?.classList.add('hidden');
                        backupWrap?.classList.remove('hidden');
                        if (backupToggle) backupToggle.innerText = 'Quay lại mã 6 số';
                        setTimeout(() => document.getElementById('twofa-backup-input')?.focus(), 50);
                    } else {
                        backupWrap?.classList.add('hidden');
                        digitsWrap?.classList.remove('hidden');
                        if (backupToggle) backupToggle.innerText = 'Dùng mã dự phòng';
                        setTimeout(() => document.querySelector('#twofa-digits-wrap .twofa-digit')?.focus(), 50);
                    }
                },
                closeModal: (wasSuccess = false) => {
                    const modal = document.getElementById('twofa-modal');
                    const content = document.getElementById('twofa-content');
                    const st = app.twofa._modalState;
                    app.twofa._modalState = null;
                    if (content) {
                        content.classList.remove('modal-content-enter');
                        content.classList.add('modal-content-leave');
                    }
                    setTimeout(() => {
                        modal?.classList.add('hidden');
                        content?.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                        if (!wasSuccess && st && typeof st.onCancel === 'function') st.onCancel();
                    }, 160);
                },
                submitModal: async () => {
                    const st = app.twofa._modalState;
                    if (!st || st.submitting) return;
                    const errEl = document.getElementById('twofa-modal-error');
                    const submitBtn = document.getElementById('twofa-submit-btn');
                    let code = '';
                    if (st.useBackup) {
                        code = (document.getElementById('twofa-backup-input')?.value || '').trim().toUpperCase();
                        if (!code) {
                            if (errEl) { errEl.innerText = 'Vui lòng nhập mã dự phòng.'; errEl.classList.remove('hidden'); }
                            return;
                        }
                    } else {
                        const inputs = Array.from(document.querySelectorAll('#twofa-digits-wrap .twofa-digit'));
                        code = inputs.map(i => i.value.trim()).join('');
                        if (!/^\d{6}$/.test(code)) {
                            if (errEl) { errEl.innerText = 'Vui lòng nhập đủ 6 chữ số.'; errEl.classList.remove('hidden'); }
                            return;
                        }
                    }
                    st.submitting = true;
                    const origText = submitBtn ? submitBtn.innerText : 'Xác nhận';
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                    }
                    if (errEl) { errEl.innerText = ''; errEl.classList.add('hidden'); }
                    try {
                        const result = typeof st.onSubmit === 'function' ? await st.onSubmit(code) : { ok: true };
                        if (result && result.ok) {
                            app.twofa.closeModal(true);
                        } else {
                            st.submitting = false;
                            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = origText; }
                            if (errEl) { errEl.innerText = result?.error || 'Mã xác thực không đúng.'; errEl.classList.remove('hidden'); }
                            if (!st.useBackup) {
                                const inputs = Array.from(document.querySelectorAll('#twofa-digits-wrap .twofa-digit'));
                                inputs.forEach(i => { i.value = ''; });
                                inputs[0]?.focus();
                            }
                        }
                    } catch (e) {
                        st.submitting = false;
                        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = origText; }
                        if (errEl) { errEl.innerText = e?.message || 'Đã xảy ra lỗi.'; errEl.classList.remove('hidden'); }
                    }
                },
                rotateBackupCodes: () => {
                    app.twofa.openModal({
                        title: 'Tạo lại mã dự phòng',
                        desc: 'Nhập mã 6 số từ ứng dụng xác thực.',
                        allowBackup: false,
                        onSubmit: async (code) => {
                            const res = await app.twofa._api({ action: 'rotate_backup', code });
                            if (!res || !res.success) return { ok: false, error: res?.error || 'Mã xác thực không đúng.' };
                            setTimeout(() => {
                                app.twofa._showBackupCodesModal(res.backup_codes || [], 'Mã dự phòng mới', () => {
                                    app.twofa.loadSettingsUI();
                                });
                            }, 200);
                            return { ok: true };
                        }
                    });
                },
                disable: () => {
                    app.twofa.openModal({
                        title: 'Xóa xác thực 2 bước',
                        desc: 'Nhập mã 6 số từ ứng dụng xác thực để xóa 2FA.',
                        allowBackup: true,
                        altLabel: 'Mất thiết bị 2FA? Gửi mã qua email',
                        onAlt: () => app.twofa.disableViaEmail(),
                        onSubmit: async (code) => {
                            const res = await app.twofa._api({ action: 'disable', code });
                            if (!res || !res.success) return { ok: false, error: res?.error || 'Mã xác thực không đúng.' };
                            if (app.user) app.twofa.clearStoredToken(app.user.id);
                            app.toast && app.toast.show('success', 'Thành công', 'Đã xóa 2FA.');
                            app.twofa.loadSettingsUI();
                            return { ok: true };
                        }
                    });
                },
                disableViaEmail: async () => {
                    const errEl = document.getElementById('twofa-modal-error');
                    const altBtn = document.getElementById('twofa-alt-action-btn');
                    if (altBtn) { altBtn.disabled = true; altBtn.innerText = 'Đang gửi mã qua email...'; }
                    const reqRes = await app.twofa._api({ action: 'request_disable_email' });
                    if (!reqRes || !reqRes.success) {
                        if (altBtn) { altBtn.disabled = false; altBtn.innerText = 'Mất thiết bị 2FA? Gửi mã qua email'; }
                        if (errEl) { errEl.innerText = reqRes?.error || 'Không thể gửi mã qua email.'; errEl.classList.remove('hidden'); }
                        return;
                    }
                    app.twofa.openModal({
                        title: 'Xóa 2FA qua Email',
                        desc: `Nhập mã 6 số vừa gửi tới ${reqRes.email || 'email của bạn'}.`,
                        allowBackup: false,
                        onSubmit: async (code) => {
                            const res = await app.twofa._api({ action: 'confirm_disable_email', code });
                            if (!res || !res.success) return { ok: false, error: res?.error || 'Mã email không đúng.' };
                            if (app.user) app.twofa.clearStoredToken(app.user.id);
                            app.toast && app.toast.show('success', 'Thành công', 'Đã xóa 2FA.');
                            app.twofa.loadSettingsUI();
                            return { ok: true };
                        }
                    });
                },
                trustEmailLogin: async (userId) => {
                    try {
                        const res = await app.twofa._api({ action: 'trust_email_login' });
                        if (res && res.success && res.verify_token) {
                            app.twofa.setStoredToken(userId, res.verify_token);
                        }
                    } catch {}
                },
                promptVerifyCode: (userId) => {
                    return new Promise((resolve) => {
                        app.twofa.openModal({
                            title: 'Xác thực 2 bước',
                            desc: 'Nhập mã 6 số từ ứng dụng xác thực.',
                            allowBackup: true,
                            onSubmit: async (code) => {
                                const res = await app.twofa._api({ action: 'verify', code });
                                if (res && res.success && res.verify_token) {
                                    app.twofa.setStoredToken(userId, res.verify_token);
                                    resolve(true);
                                    return { ok: true };
                                }
                                return { ok: false, error: res?.error || 'Mã xác thực không đúng.' };
                            },
                            onCancel: async () => {
                                app.twofa.clearStoredToken(userId);
                                try { await window.sb.auth.signOut(); } catch {}
                                try { sessionStorage.removeItem('VNBA_SESS_AUTH'); } catch {}
                                await app.setUser(null);
                                resolve(false);
                            }
                        });
                    });
                },
                verifyAfterLogin: async (userId) => {
                    const st = await app.twofa.fetchStatus();
                    if (!st || !st.success || !st.enabled || st.verified_session) return true;
                    return await app.twofa.promptVerifyCode(userId);
                },
                ensureSessionVerified: async (userId) => {
                    const st = await app.twofa.fetchStatus();
                    if (!st || !st.success || !st.enabled || st.verified_session) return true;
                    return await app.twofa.promptVerifyCode(userId);
                }
            },

    captcha: {
                widgetId: null,
                resolvePromise: null,
                rejectPromise: null,
                timeoutTimer: null,
                isOpen: false,
                request: () => {
                    return new Promise((resolve, reject) => {
                        app.captcha.resolvePromise = resolve;
                        app.captcha.rejectPromise = reject;
                        app.captcha.openModal();
                    });
                },
                openModal: () => {
                    if(app.captcha.isOpen) return;
                    app.captcha.isOpen = true;
                    const modal = document.getElementById('captcha-modal');
                    const content = document.getElementById('captcha-content');
                    const container = document.getElementById('captcha-container');
                    const status = document.getElementById('captcha-status');
                    const actions = document.getElementById('captcha-actions');
                    modal.classList.remove('hidden');
                    setTimeout(() => {
                        modal.classList.remove('opacity-0');
                        content.classList.remove('scale-95');
                    }, 10);
                    status.innerText = "Đang kiểm tra...";
                    status.className = "text-xs font-bold text-muted-foreground mt-2 h-4 text-center";
                    actions.classList.add('hidden');
                    if (window.turnstile) {
                        if (app.captcha.widgetId !== null) {
                            window.turnstile.reset(app.captcha.widgetId);
                        } else {
                            container.innerHTML = '';
                            app.captcha.widgetId = window.turnstile.render(container, {
                                sitekey: '0x4AAAAAAC0MVeewmy6kwkTF',
                                callback: app.captcha.onSuccess,
                                'error-callback': app.captcha.onError,
                                'timeout-callback': app.captcha.onError
                            });
                        }
                    } else {
                        status.innerText = "Lỗi: Không tải được hệ thống xác thực.";
                        status.className = "text-xs font-bold text-red-500 mt-2 h-4 text-center";
                        actions.classList.remove('hidden');
                    }
                    clearTimeout(app.captcha.timeoutTimer);
                    app.captcha.timeoutTimer = setTimeout(() => {
                        status.innerText = "Kiểm tra quá hạn (12s). Vui lòng thử lại.";
                        status.className = "text-xs font-bold text-amber-600 mt-2 h-4 text-center";
                        actions.classList.remove('hidden');
                    }, 12000);
                },
                onSuccess: (token) => {
                    clearTimeout(app.captcha.timeoutTimer);
                    const status = document.getElementById('captcha-status');
                    status.innerText = "Xác thực thành công!";
                    status.className = "text-xs font-bold text-green-600 mt-2 h-4 text-center";
                    setTimeout(() => {
                        app.captcha.closeModal();
                        if (app.captcha.resolvePromise) {
                            app.captcha.resolvePromise(token);
                            app.captcha.resolvePromise = null;
                            app.captcha.rejectPromise = null;
                        }
                    }, 500);
                },
                onError: () => {
                    clearTimeout(app.captcha.timeoutTimer);
                    const status = document.getElementById('captcha-status');
                    const actions = document.getElementById('captcha-actions');
                    status.innerText = "Xác thực thất bại.";
                    status.className = "text-xs font-bold text-red-600 mt-2 h-4 text-center";
                    actions.classList.remove('hidden');
                },
                retry: () => {
                    const actions = document.getElementById('captcha-actions');
                    const status = document.getElementById('captcha-status');
                    actions.classList.add('hidden');
                    status.innerHTML = '<span class="tracker-dots tracker-dots-xs mr-1.5" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải lại...';
                    status.className = "text-xs font-bold text-muted-foreground mt-2 h-4 text-center";
                    if (window.turnstile && app.captcha.widgetId !== null) {
                        window.turnstile.reset(app.captcha.widgetId);
                    }
                    clearTimeout(app.captcha.timeoutTimer);
                    app.captcha.timeoutTimer = setTimeout(() => {
                        status.innerText = "Kiểm tra quá hạn (12s). Vui lòng thử lại.";
                        status.className = "text-xs font-bold text-amber-600 mt-2 h-4 text-center";
                        actions.classList.remove('hidden');
                    }, 12000);
                },
                closeModal: () => {
                    app.captcha.isOpen = false;
                    clearTimeout(app.captcha.timeoutTimer);
                    const modal = document.getElementById('captcha-modal');
                    const content = document.getElementById('captcha-content');
                    modal.classList.add('opacity-0');
                    content.classList.add('scale-95');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                    }, 300);
                },
                cancel: () => {
                    app.captcha.closeModal();
                    if (app.captcha.rejectPromise) {
                        app.captcha.rejectPromise(new Error("CAPTCHA_CANCELLED"));
                        app.captcha.resolvePromise = null;
                        app.captcha.rejectPromise = null;
                    }
                }
            },

    qrLogin: {
            peer: null,
            conn: null,
            timer: null,
            clientTimer: null,
            timeLeft: 180,
            isSuccess: false,
            startHost: () => {
                const modal = document.getElementById('qr-login-host-modal');
                const loading = document.getElementById('qr-login-loading');
                const qrContainer = document.getElementById('qr-login-qrcode-container');
                const countdownEl = document.getElementById('qr-login-countdown');
                const statusText = document.getElementById('qr-login-status-text');
                modal.classList.remove('hidden');
                qrContainer.innerHTML = '';
                loading.classList.remove('hidden');
                statusText.innerText = "Đang tạo mã QR...";
                countdownEl.innerText = "03:00";
                app.ui.lockScroll();
                if (app.qrLogin.peer) {
                    try { app.qrLogin.peer.destroy(); } catch(e){}
                }
                app.qrLogin.peer = new Peer();
                app.qrLogin.peer.on('open', (id) => {
                    loading.classList.add('hidden');
                    const isLocalDev = ['localhost', '127.0.0.1'].includes(window.location.hostname);
                    const loginUrl = !isLocalDev
                        ? app.utils.getShortUrl('/login?qr=' + id)
                        : (window.location.origin + '/login?qr=' + id);
                    new QRCode(qrContainer, {
                        text: loginUrl, width: 224, height: 224,
                        colorDark : "#000000", colorLight : "#ffffff",
                        correctLevel : QRCode.CorrectLevel.H
                    });
                    app.qrLogin.startCountdown();
                });
                app.qrLogin.peer.on('error', (err) => {
                    console.error("Host QR Peer error:", err);
                    statusText.innerText = "Lỗi kết nối máy chủ QR. Đang thử lại...";
                });
                app.qrLogin.peer.on('connection', (conn) => {
                    if (app.qrLogin.conn && app.qrLogin.conn.open) {
                        try { conn.close(); } catch {}
                        return;
                    }
                    app.qrLogin.conn = conn;
                    conn.on('open', () => {
                        loading.classList.remove('hidden');
                        statusText.innerText = "Vui lòng xác nhận trên thiết bị quét...";
                        if(app.qrLogin.timer) clearInterval(app.qrLogin.timer);
                        countdownEl.innerText = "Đang chờ...";
                        conn.send({ type: 'host_info', userAgent: navigator.userAgent });
                    });
                    conn.on('data', async (data) => {
                        if (!data || typeof data !== 'object') return;
                        if (data.type === 'login_token') {
                            if (typeof data.access_token !== 'string' || typeof data.refresh_token !== 'string') {
                                app.ui.showAlert('Dữ liệu phiên QR không hợp lệ.');
                                app.qrLogin.cancelHost();
                                return;
                            }
                            statusText.innerText = "Đang đăng nhập hệ thống...";
                            try {
                                // Strictly verify tokens via setSession (never write unverified peer tokens into localStorage)
                                const { data: sessData, error: sessErr } = await window.sb.auth.setSession({
                                    access_token: data.access_token,
                                    refresh_token: data.refresh_token
                                });
                                if (sessErr || !sessData?.session) throw (sessErr || new Error('Phiên không hợp lệ'));

                                conn.send({ type: 'success' });
                                setTimeout(() => {
                                    window.location.href = '/';
                                }, 800);
                            } catch (e) {
                                console.error("setSession error:", e);
                                app.ui.showAlert("Lỗi khi đăng nhập bằng QR: " + app.utils.escapeHtml(e?.message || 'Phiên không hợp lệ'));
                                app.qrLogin.cancelHost();
                            }
                        } else if (data.type === 'login_link' && typeof data.url === 'string') {
                            // Block open redirects and javascript:/data: URIs from untrusted peers
                            try {
                                const parsed = new URL(data.url, window.location.origin);
                                if (parsed.origin !== window.location.origin || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
                                    throw new Error('Untrusted redirect origin');
                                }
                                statusText.innerText = "Đang chuyển hướng đăng nhập...";
                                conn.send({ type: 'success' });
                                setTimeout(() => {
                                    window.location.href = parsed.toString();
                                }, 800);
                            } catch {
                                app.ui.showAlert('Liên kết đăng nhập QR không hợp lệ.');
                                app.qrLogin.cancelHost();
                            }
                        } else if (data.type === 'cancel') {
                            app.ui.showAlert("Đăng nhập bị từ chối từ thiết bị quét.");
                            app.qrLogin.cancelHost();
                        }
                    });
                    conn.on('close', () => {
                        const curText = statusText ? statusText.innerText : '';
                        if (!curText.includes("Đang đăng nhập") && !curText.includes("Đang chuyển hướng")) {
                            app.qrLogin.cancelHost();
                        }
                    });
                });
            },
            startCountdown: () => {
                app.qrLogin.timeLeft = 180;
                const timerEl = document.getElementById('qr-login-countdown');
                if(app.qrLogin.timer) clearInterval(app.qrLogin.timer);
                app.qrLogin.timer = setInterval(() => {
                    app.qrLogin.timeLeft--;
                    const m = Math.floor(app.qrLogin.timeLeft / 60).toString().padStart(2, '0');
                    const s = (app.qrLogin.timeLeft % 60).toString().padStart(2, '0');
                    timerEl.innerText = m + ':' + s;
                    if (app.qrLogin.timeLeft <= 0) {
                        app.ui.showAlert("Mã QR đã hết hạn (3 phút). Vui lòng tạo lại.");
                        app.qrLogin.cancelHost();
                    }
                }, 1000);
            },
            cancelHost: () => {
                if(app.qrLogin.timer) clearInterval(app.qrLogin.timer);
                if(app.qrLogin.conn) {
                    try { app.qrLogin.conn.close(); } catch(e){}
                    app.qrLogin.conn = null;
                }
                if(app.qrLogin.peer) {
                    try { app.qrLogin.peer.destroy(); } catch(e){}
                    app.qrLogin.peer = null;
                }
                document.getElementById('qr-login-host-modal').classList.add('hidden');
                app.ui.unlockScroll();
            },
            initClient: async (hostId, clientType = '') => {
                app.qrLogin.isSuccess = false;
                const searchClient = new URLSearchParams(window.location.search).get('client') || clientType || '';
                if (!app.user) {
                    sessionStorage.setItem('pending_qr_login', hostId);
                    if (searchClient) sessionStorage.setItem('pending_qr_client', searchClient);
                    app.ui.showAlert("Bạn cần đăng nhập vào tài khoản trên trình duyệt trước khi cấp quyền cho ứng dụng.", () => {
                        app.utils.navigate('/auth');
                    });
                    return;
                }
                app.qrLogin.currentClientType = searchClient;
                try {
                    window.history.replaceState(null, null, '/');
                } catch(e){}

                const modal = document.getElementById('qr-login-confirm-modal');
                const btnConfirm = document.getElementById('qr-confirm-btn');
                const avatarImg = document.getElementById('qr-confirm-avatar');
                const deviceText = document.getElementById('qr-confirm-device');
                deviceText.innerText = "Đang kết nối để lấy thông tin thiết bị...";
                app.qrLogin.getIP();
                modal.classList.remove('hidden');
                app.ui.lockScroll();

                let timeLeft = 5;
                if (app.qrLogin.clientTimer) clearInterval(app.qrLogin.clientTimer);
                app.qrLogin.clientTimer = setInterval(() => {
                    timeLeft--;
                    if (timeLeft <= 0) {
                        clearInterval(app.qrLogin.clientTimer);
                        btnConfirm.disabled = false;
                        btnConfirm.classList.remove('opacity-50', 'cursor-not-allowed');
                        btnConfirm.innerText = "Đăng nhập";
                    } else {
                        btnConfirm.innerText = 'Đăng nhập (' + timeLeft + ')';
                    }
                }, 1000);

                if (app.qrLogin.peer) {
                    try { app.qrLogin.peer.destroy(); } catch(e){}
                }
                app.qrLogin.peer = new Peer();
                app.qrLogin.peer.on('error', (err) => {
                    console.error("Client QR Peer error:", err);
                    if (!app.qrLogin.isSuccess) {
                        app.ui.showAlert("Không thể kết nối với thiết bị chờ đăng nhập. Vui lòng quét lại.");
                        app.qrLogin.closeClient();
                    }
                });
                app.qrLogin.peer.on('open', () => {
                    app.qrLogin.conn = app.qrLogin.peer.connect(hostId, { reliable: true });
                    app.qrLogin.conn.on('error', (err) => {
                        console.error("Client QR Conn error:", err);
                        if (!app.qrLogin.isSuccess) {
                            app.ui.showAlert("Lỗi kết nối với thiết bị chờ đăng nhập. Vui lòng quét lại.");
                            app.qrLogin.closeClient();
                        }
                    });
                    app.qrLogin.conn.on('data', (data) => {
                        if (data.type === 'host_info') {
                            deviceText.innerText = data.userAgent || 'Trình duyệt không xác định';
                            deviceText.className = "text-[10px] font-mono text-foreground break-words leading-tight mt-0.5";
                        }
                        else if (data.type === 'success') {
                            app.qrLogin.isSuccess = true;
                            app.ui.showAlert(
                                '<div class="text-left">' +
                                    '<p class="text-sm font-bold text-green-600 mb-2"><i class="fa-solid fa-check-circle mr-1"></i> Đăng nhập thành công!</p>' +
                                    '<p class="text-xs text-foreground mb-2">Thiết bị yêu cầu đã được cấp quyền truy cập hệ thống.</p>' +
                                    '<div class="bg-card border border-border p-3 rounded-md mt-3 shadow-sm">' +
                                        '<p class="text-[10.5px] text-foreground font-medium leading-relaxed m-0">' +
                                            '<i class="fa-solid fa-triangle-exclamation text-amber-500 mr-1"></i>' +
                                            'Nếu bạn nghi ngờ rủi ro, hãy vào <a href="javascript:void(0)" onclick="app.ui.closeAlert(true); setTimeout(() => { app.settings.open(); app.settings.switchTab(\'security\'); }, 300);" class="font-bold text-red-600 hover:text-red-800 transition underline">Cài đặt > Bảo mật > Đăng xuất tất cả</a> để vô hiệu hóa quyền truy cập ngay lập tức.' +
                                        '</p>' +
                                    '</div>' +
                                '</div>',
                                () => { app.utils.navigate('/'); },
                                null,
                                { title: "Xác thực QR hoàn tất", btnOkText: "Đã hiểu" }
                            );
                            app.qrLogin.closeClient();
                        }
                    });
                    app.qrLogin.conn.on('close', () => {
                        if (app.qrLogin.isSuccess) return;
                        app.ui.showAlert("Mất kết nối với thiết bị chờ đăng nhập. Vui lòng quét lại.");
                        app.utils.navigate('/');
                        app.qrLogin.closeClient();
                    });
                });
            },
            getIP: async () => {
                try {
                    const res = await fetch('https://api.ipify.org?format=json');
                    const data = await res.json();
                    document.getElementById('qr-confirm-ip').innerText = data.ip || 'Không thể lấy IP';
                } catch(e) {
                    document.getElementById('qr-confirm-ip').innerText = 'Không thể lấy IP';
                }
            },
            confirmClient: async () => {
                const btn = document.getElementById('qr-confirm-btn');
                btn.disabled = true;
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                try {
                    const { data, error } = await window.sb.auth.getSession();
                    if (error || !data.session || !data.session.access_token) {
                        throw new Error("Lấy phiên đăng nhập thất bại. Vui lòng tải lại trang.");
                    }
                    if (!app.qrLogin.conn || !app.qrLogin.conn.open) {
                        throw new Error("Không thể kết nối với thiết bị chờ. Vui lòng quét lại mã QR.");
                    }
                    app.qrLogin.conn.send({
                        type: 'login_token',
                        access_token: data.session.access_token,
                        refresh_token: data.session.refresh_token || data.session.access_token,
                        user: data.session.user
                    });
                } catch (e) {
                    app.ui.showAlert(e.message);
                    btn.disabled = false;
                    btn.innerText = "Thử lại";
                }
            },
            cancelClient: () => {
                app.qrLogin.isSuccess = true;
                if (app.qrLogin.conn && app.qrLogin.conn.open) {
                    try { app.qrLogin.conn.send({ type: 'cancel' }); } catch(e){}
                }
                app.ui.showAlert("Đã hủy quá trình đăng nhập qua QR.", () => {
                    app.utils.navigate('/');
                });
                app.qrLogin.closeClient();
            },
            closeClient: () => {
                if (app.qrLogin.clientTimer) clearInterval(app.qrLogin.clientTimer);
                if (app.qrLogin.conn) {
                    try {
                        app.qrLogin.conn.removeAllListeners?.();
                        app.qrLogin.conn.close();
                    } catch(e){}
                    app.qrLogin.conn = null;
                }
                if (app.qrLogin.peer) {
                    try { app.qrLogin.peer.destroy(); } catch(e){}
                    app.qrLogin.peer = null;
                }
                document.getElementById('qr-login-confirm-modal').classList.add('hidden');
                app.ui.unlockScroll();
            }
        },

    profileIntro: {
                previewedPhoto: null,
                openPhotoSelector: async () => {
                    const modal = document.getElementById('fav-photo-modal');
                    const content = document.getElementById('fav-photo-content');
                    document.getElementById('fav-photo-url-input').value = '';
                    document.getElementById('fav-photo-preview-area').classList.add('hidden');
                    document.getElementById('fav-photo-error').classList.add('hidden');
                    const btnSave = document.getElementById('btn-save-fav-photo');
                    btnSave.disabled = true;
                    btnSave.classList.add('opacity-50', 'cursor-not-allowed');
                    app.profileIntro.previewedPhoto = null;
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);
                },
                closePhotoSelector: () => {
                    const modal = document.getElementById('fav-photo-modal');
                    const content = document.getElementById('fav-photo-content');
                    content.classList.remove('opacity-100', 'scale-100');
                    content.classList.add('opacity-0', 'scale-95');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        app.ui.unlockScroll();
                    }, 200);
                },
                previewFavPhotoFromUrl: async (url) => {
                    const previewArea = document.getElementById('fav-photo-preview-area');
                    const errorBox = document.getElementById('fav-photo-error');
                    const errorText = document.getElementById('fav-photo-error-text');
                    const btnSave = document.getElementById('btn-save-fav-photo');
                    const imgEl = document.getElementById('fav-photo-preview-img');
                    const plateEl = document.getElementById('fav-photo-preview-plate');
                    const opEl = document.getElementById('fav-photo-preview-op');
                    const genericErrorMsg = "Ảnh không hợp lệ. Chỉ chấp nhận ảnh VNBUSARCHIVE và là của bạn.";
                    btnSave.disabled = true;
                    btnSave.classList.add('opacity-50', 'cursor-not-allowed');
                    errorBox.classList.add('hidden');
                    previewArea.classList.add('hidden');
                    app.profileIntro.previewedPhoto = null;
                    const val = url.trim();
                    if (!val) return;
                    const match = val.match(/\/photo\/(\d+)/i);
                    if (!match) {
                        errorText.innerText = genericErrorMsg;
                        errorBox.classList.remove('hidden');
                        return; 
                    }
                    const photoId = match[1];
                    previewArea.classList.remove('hidden');
                    imgEl.src = 'https://placehold.co/400x300/f3f4f6/a1a1aa?text=Dang+tai...';
                    plateEl.innerText = 'Đang kiểm tra dữ liệu...';
                    opEl.innerText = '';
                    try {
                        const { data, error } = await window.sb.from('photos')
                            .select('id, url, license_plate, operator, uploader_id, status')
                            .eq('id', photoId)
                            .single();
                        if (error || !data) throw new Error();
                        if (data.status !== 'approved') throw new Error();
                        if (data.uploader_id !== app.user.id) throw new Error();
                        app.profileIntro.previewedPhoto = data;
                        imgEl.src = app.utils.getProxiedUrl(data.url, 'preview.jpg', 'thumb');
                        plateEl.innerText = app.utils.displayPlate(data.license_plate);
                        opEl.innerText = data.operator || 'Không rõ đơn vị';
                        btnSave.disabled = false;
                        btnSave.classList.remove('opacity-50', 'cursor-not-allowed');
                    } catch (e) {
                        previewArea.classList.add('hidden');
                        errorText.innerText = genericErrorMsg;
                        errorBox.classList.remove('hidden');
                    }
                },
                confirmSaveFavPhoto: async () => {
                    if (!app.profileIntro.previewedPhoto) return;
                    try {
                        await app.captcha.request();
                    } catch (err) {
                        if (err.message !== "CAPTCHA_CANCELLED") {
                            app.ui.showAlert("Lỗi xác thực Captcha.");
                        }
                        return; 
                    }
                    const { id, url } = app.profileIntro.previewedPhoto;
                    const btnSave = document.getElementById('btn-save-fav-photo');
                    const origText = btnSave.innerHTML;
                    btnSave.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                    btnSave.disabled = true;
                    await app.profileIntro.saveFavPhoto(id, url);
                    btnSave.innerHTML = origText;
                    btnSave.disabled = false;
                },
                saveFavPhoto: async (photoId, url) => {
                    try {
                        const { error } = await window.sb.from('profiles').update({ favorite_photo_id: photoId }).eq('id', app.user.id);
                        if (error) throw error;
                        app.profileIntro.closePhotoSelector();
                        const favContainer = document.getElementById('profile-fav-photo-container');
                        const favControls = document.getElementById('profile-fav-photo-controls');
                        const btnAddFav = document.getElementById('btn-add-fav-photo');
                        const placeholderWrap = document.getElementById('fav-photo-placeholder');
                        if(placeholderWrap) {
                            placeholderWrap.classList.add('hidden');
                            placeholderWrap.classList.remove('flex');
                        }
                        favContainer.innerHTML = `
                            <img loading="lazy" decoding="async" src="${app.utils.getProxiedUrl(url, 'fav.jpg', 'thumb')}" class="absolute inset-0 w-full h-full object-cover cursor-pointer transition-transform duration-700 pointer-events-auto" onclick="app.views.loadDetail(${photoId})">
                        `;
                        favControls.classList.remove('hidden');
                        favControls.classList.add('flex');
                        btnAddFav.classList.add('hidden');
                        btnAddFav.classList.remove('flex');
                        app.toast.show('success', 'Thành công', 'Đã đặt ảnh tâm đắc thành công!');
                    } catch (e) {
                        app.ui.showAlert("Lỗi cài đặt ảnh: " + e.message);
                    }
                },
                deleteFavPhoto: async () => {
                    app.ui.showAlert("Bạn có chắc chắn muốn gỡ Ảnh tâm đắc?", async () => {
                        try {
                            const { error } = await window.sb.from('profiles').update({ favorite_photo_id: null }).eq('id', app.user.id);
                            if (error) throw error;
                            const favContainer = document.getElementById('profile-fav-photo-container');
                            const favControls = document.getElementById('profile-fav-photo-controls');
                            const btnAddFav = document.getElementById('btn-add-fav-photo');
                            const placeholderWrap = document.getElementById('fav-photo-placeholder');
                            favContainer.innerHTML = '';
                            if(placeholderWrap) {
                                placeholderWrap.classList.add('hidden');
                                placeholderWrap.classList.remove('flex');
                            }
                            favControls.classList.add('hidden');
                            favControls.classList.remove('flex');
                            btnAddFav.classList.remove('hidden');
                            btnAddFav.classList.add('flex');
                        } catch (e) {
                            app.ui.showAlert("Lỗi gỡ ảnh: " + e.message);
                        }
                    }, null, { title: "Xác nhận gỡ ảnh", btnOkText: "Gỡ ảnh", btnCancelText: "Hủy bỏ" });
                }
            },

    onboarding: {
                currentStep: 1,
                isOpen: false,
                check: () => {
                    const isHome = window.location.pathname === '/' || window.location.pathname === '';
                    const onboarded = localStorage.getItem('vnbus_onboarded');
                    if (!onboarded && isHome) {
                        setTimeout(() => { app.onboarding.open(); }, 800);
                    }
                },
                open: () => {
                    if (app.onboarding.isOpen) return;
                    app.onboarding.isOpen = true;
                    app.onboarding.currentStep = 1;
                    app.preference.tempSelection = app.preference.current || 'both';
                    app.onboarding.updatePrefUI();
                    if (app.user) {
                        document.getElementById('onb-auth-guest').classList.add('hidden');
                        document.getElementById('onb-auth-logged').classList.remove('hidden');
                        document.getElementById('onb-user-name').innerText = app.username || 'Bạn';
                        const avatarEl = document.getElementById('onb-user-avatar');
                        try {
                            window.sb.from('profiles').select('avatar_url').eq('id', app.user.id).single().then(({data}) => {
                                if (data && data.avatar_url) avatarEl.src = app.utils.getProxiedUrl(data.avatar_url.replace(/"/g, ''), 'avatar.jpg', 'avatar');
                                else avatarEl.src = 'https://files.catbox.moe/zzh1q1.png';
                            });
                        } catch(e) {}
                    } else {
                        document.getElementById('onb-auth-guest').classList.remove('hidden');
                        document.getElementById('onb-auth-logged').classList.add('hidden');
                    }
                    app.onboarding.renderStep(1, false);
                    const modal = document.getElementById('onboarding-modal');
                    const content = document.getElementById('onboarding-content');
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);
                },
                next: () => {
                    if (app.onboarding.currentStep < 4) {
                        app.onboarding.currentStep++;
                        app.onboarding.renderStep(app.onboarding.currentStep, false);
                    } else {
                        app.onboarding.complete(true);
                    }
                },
                prev: () => {
                    if (app.onboarding.currentStep > 1) {
                        app.onboarding.currentStep--;
                        app.onboarding.renderStep(app.onboarding.currentStep, true);
                    }
                },
                renderStep: (step, isBackwards) => {
                    const segments = document.querySelectorAll('.onb-segment');
                    segments.forEach((seg, idx) => {
                        if (idx < step) seg.classList.add('active');
                        else seg.classList.remove('active');
                    });
                    document.querySelectorAll('.onb-slide').forEach(slide => {
                        slide.classList.remove('active', 'slide-left');
                    });
                    const activeSlide = document.getElementById('onb-step-' + step);
                    if (isBackwards) activeSlide.classList.add('slide-left', 'active');
                    else activeSlide.classList.add('active');
                    const btnPrev = document.getElementById('onb-btn-prev');
                    const btnNext = document.getElementById('onb-btn-next');
                    if (step === 1) {
                        btnPrev.style.visibility = 'hidden';
                        btnNext.innerHTML = 'Tiếp tục <i class="fa-solid fa-arrow-right"></i>';
                        btnNext.style.visibility = 'visible';
                    } else if (step === 4) {
                        btnPrev.style.visibility = 'visible';
                        btnNext.innerHTML = 'Hoàn thành <i class="fa-solid fa-check"></i>';
                        btnNext.style.visibility = 'visible';
                    } else if (step === 3 && !app.user) {
                        btnPrev.style.visibility = 'visible';
                        btnNext.style.visibility = 'hidden';
                    } else {
                        btnPrev.style.visibility = 'visible';
                        btnNext.innerHTML = 'Tiếp tục <i class="fa-solid fa-arrow-right"></i>';
                        btnNext.style.visibility = 'visible';
                    }
                },
                updatePrefUI: () => {
                    ['bus', 'coach', 'both'].forEach(type => {
                        const btn = document.getElementById(`onb-pref-${type}`);
                        if (!btn) return;
                        if (app.preference.tempSelection === type) {
                            btn.className = "pref-option cursor-pointer border border-black bg-black text-white rounded-xl p-3.5 shadow-sm transition-colors flex items-center gap-4";
                            btn.querySelector('.rounded-full').className = "w-10 h-10 rounded-full bg-card text-foreground border-transparent flex items-center justify-center shrink-0 transition-colors";
                            btn.querySelector('p').className = "text-[11px] font-medium text-gray-300 mt-0.5";
                        } else {
                            btn.className = "pref-option cursor-pointer border border-border bg-card text-foreground rounded-xl p-3.5 shadow-sm hover:border-ring transition-colors flex items-center gap-4";
                            btn.querySelector('.rounded-full').className = "w-10 h-10 rounded-full bg-muted text-foreground border-transparent flex items-center justify-center shrink-0 transition-colors";
                            btn.querySelector('p').className = "text-[11px] font-medium text-muted-foreground mt-0.5";
                        }
                    });
                },
                complete: (savePreferences = true, redirectUrl = null) => {
                    localStorage.setItem('vnbus_onboarded', 'true');
                    localStorage.setItem('vnbus_news_last_seen', new Date().toDateString());
                    if (savePreferences) {
                        app.preference.current = app.preference.tempSelection || 'both';
                        localStorage.setItem('vnbus_preference', app.preference.current);
                        if (app.user) {
                            const curWmMode = localStorage.getItem('vnbus_wm_mode') || (app.wmState && app.wmState.mode) || 'basic';
                            window.sb.from('profiles').select('preferences').eq('id', app.user.id).single().then(({ data, error }) => {
                                if (error || !data) return;
                                const existingPrefs = data.preferences ? { ...data.preferences } : {};
                                existingPrefs.type = app.preference.current;
                                existingPrefs.wmMode = curWmMode;
                                existingPrefs.pinnedLocations = app.preference.pinnedLocations || [];
                                window.sb.from('profiles').update({ preferences: existingPrefs }).eq('id', app.user.id).then(()=>{});
                            });
                        }
                    }
                    const modal = document.getElementById('onboarding-modal');
                    const content = document.getElementById('onboarding-content');
                    content.classList.remove('opacity-100', 'scale-100');
                    content.classList.add('opacity-0', 'scale-95');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        app.ui.unlockScroll();
                        app.onboarding.isOpen = false;
                        if (redirectUrl) {
                            app.utils.navigate(redirectUrl);
                        } else {
                            app.views.loadHome(true);
                        }
                    }, 200);
                }
            }
});
