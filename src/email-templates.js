const EMAIL_LOGO_URL = 'https://www.vnbusarchive.io.vn/media/combination-b.png';
const EMAIL_CTA_STYLE = "display:inline-block; padding:11px 22px; background-color:#e4e4e7; background-image:linear-gradient(180deg, rgba(250,250,250,0.92) 0%, rgba(212,212,216,0.84) 100%); color:#18181b; font-size:13px; font-weight:600; text-decoration:none; border-radius:10px; border:1px solid rgba(255,255,255,0.88); box-shadow:inset 0 1px 0 rgba(255,255,255,0.55), 0 1px 2px rgba(0,0,0,0.4); letter-spacing:-0.01em;";

function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

export function buildDarkEmailShell({ title, preheader, heading, bodyHtml }) {
    return `<!DOCTYPE html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root { color-scheme: dark; supported-color-schemes: dark; }
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        table { border-collapse: separate; border-spacing: 0; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #09090b !important; color: #fafafa !important; font-family: 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; }
        a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
        @media only screen and (max-width: 520px) {
            .outer-pad { padding: 20px 12px !important; }
            .card-pad { padding: 22px 20px !important; }
            .cta-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
        }
    </style>
</head>
<body style="margin:0; padding:0; background-color:#09090b; color:#fafafa; font-family:'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
    <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#09090b;">
        ${preheader || title}
    </div>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#09090b;">
        <tr>
            <td align="center" class="outer-pad" style="padding: 36px 16px 40px 16px;">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 540px; margin: 0 auto;">
                    <tr>
                        <td>
                            <div style="background-color:#09090b; border:1px solid #27272a; border-radius:12px; overflow:hidden;">
                                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#09090b;">
                                    <tr>
                                        <td class="card-pad" style="padding: 28px 28px 26px 28px; text-align:left; background-color:#09090b;">
                                            <div style="margin: 0 0 24px 0;">
                                                <a href="https://www.vnbusarchive.io.vn" target="_blank" style="text-decoration:none; display:inline-block;">
                                                    <img src="${EMAIL_LOGO_URL}" alt="VNBUSARCHIVE" width="168" style="display:block; width:168px; max-width:100%; height:auto; border:0;">
                                                </a>
                                            </div>
                                            ${heading ? `<h1 style="margin:0 0 14px 0; font-size:20px; font-weight:700; line-height:1.35; letter-spacing:-0.02em; color:#fafafa;">${heading}</h1>` : ''}
                                            ${bodyHtml}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 18px 28px; border-top: 1px solid #27272a; background-color: #09090b; text-align:left;">
                                            <p style="margin:0 0 8px 0; font-size:12px; line-height:1.6; color:#a1a1aa;">
                                                Bạn không thể trả lời trực tiếp email này. Vui lòng liên hệ qua <a href="mailto:lienhe@vnbusarchive.io.vn" style="color:#fafafa; text-decoration:underline; text-underline-offset:3px; font-weight:500;">lienhe@vnbusarchive.io.vn</a> để tiếp tục.
                                            </p>
                                            <p style="margin:0; font-size:11px; line-height:1.5; color:#71717a;">
                                                &copy; VNBUSARCHIVE Foundation &middot;
                                                <a href="https://www.vnbusarchive.io.vn" target="_blank" style="color:#a1a1aa; text-decoration:none;">VNBUSARCHIVE.io.vn</a> &middot;
                                                <a href="https://www.vnbusarchive.io.vn/contact" target="_blank" style="color:#a1a1aa; text-decoration:none;">Hỗ trợ</a>
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

export function getVerificationEmailHtml(email, confirmationUrl) {
    const safeEmail = escapeHtml(email);
    const safeUrl = escapeHtml(confirmationUrl);
    return buildDarkEmailShell({
        title: 'Xác minh địa chỉ Email - VNBUSARCHIVE',
        preheader: 'Hoàn tất đăng ký tài khoản VNBUSARCHIVE bằng cách xác minh email của bạn.',
        heading: 'Xác minh địa chỉ email của bạn',
        bodyHtml: `
            <p style="margin:0 0 14px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                Xin chào <strong style="color:#fafafa; font-weight:600;">${safeEmail}</strong>,
            </p>
            <p style="margin:0 0 24px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                Cảm ơn bạn đã đăng ký tài khoản tại <strong style="color:#fafafa; font-weight:600;">VNBUSARCHIVE</strong>. Nhấn vào nút bên dưới để xác minh địa chỉ email và hoàn tất đăng ký.
            </p>
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px;">
                <tr>
                    <td align="left">
                        <a href="${safeUrl}" target="_blank" class="cta-btn" style="${EMAIL_CTA_STYLE}">
                            Xác nhận Email ngay
                        </a>
                    </td>
                </tr>
            </table>
            <div style="margin-bottom:16px; background-color:#09090b; border:1px solid #27272a; border-radius:10px; padding:14px 16px;">
                <p style="margin:0 0 6px 0; font-size:11px; font-weight:600; color:#a1a1aa;">
                    Nếu nút bấm không hoạt động, hãy sao chép liên kết sau vào trình duyệt:
                </p>
                <p style="margin:0; font-size:12px; line-height:1.5; word-break:break-all; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;">
                    <a href="${safeUrl}" target="_blank" style="color:#e4e4e7; text-decoration:underline; text-underline-offset:3px;">${safeUrl}</a>
                </p>
            </div>
            <div style="background-color:#23180a; border:1px solid #713f12; border-radius:12px; padding:12px 16px;">
                <p style="margin:0 0 6px 0; font-size:12px; line-height:1.6; color:#fef08a;">
                    <strong>Lưu ý:</strong> Liên kết xác minh chỉ sử dụng được <strong>một lần</strong> và sẽ tự động hết hạn sau <strong>15 phút</strong>. Nếu liên kết hết hạn, bạn có thể yêu cầu gửi lại email xác nhận ngay trên trang đăng nhập.
                </p>
                <p style="margin:0; font-size:12px; line-height:1.6; color:#fef08a;">
                    Nếu bạn không phải người gửi yêu cầu đăng ký này, vui lòng bỏ qua email.
                </p>
            </div>
        `
    });
}

export function getDisable2faEmailHtml(email, code) {
    const safeEmail = escapeHtml(email);
    const safeCode = escapeHtml(code);
    return buildDarkEmailShell({
        title: 'Mã xác nhận xóa 2FA - VNBUSARCHIVE',
        preheader: 'Nhập mã xác nhận 6 số để tắt xác thực 2 bước trên tài khoản VNBUSARCHIVE.',
        heading: 'Xác nhận xóa xác thực 2 bước',
        bodyHtml: `
            <p style="margin:0 0 14px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                Xin chào <strong style="color:#fafafa; font-weight:600;">${safeEmail}</strong>,
            </p>
            <p style="margin:0 0 20px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                Nhập mã 6 số dưới đây để xác nhận tắt xác thực 2 bước (2FA) trên tài khoản <strong style="color:#fafafa; font-weight:600;">VNBUSARCHIVE</strong> của bạn:
            </p>
            <div style="margin-bottom:20px; background-color:#18181b; border:1px solid #27272a; border-radius:12px; padding:18px 16px; text-align:center;">
                <span style="font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size:30px; font-weight:700; letter-spacing:8px; color:#fafafa;">${safeCode}</span>
            </div>
            <div style="background-color:#23180a; border:1px solid #713f12; border-radius:12px; padding:12px 16px;">
                <p style="margin:0 0 6px 0; font-size:12px; line-height:1.6; color:#fef08a;">
                    <strong>Lưu ý:</strong> Mã xác nhận chỉ sử dụng được <strong>một lần</strong> và sẽ hết hạn sau <strong>15 phút</strong>.
                </p>
                <p style="margin:0; font-size:12px; line-height:1.6; color:#fef08a;">
                    Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email và đổi mật khẩu ngay.
                </p>
            </div>
        `
    });
}
