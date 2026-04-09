import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        const { imageBase64, metadata, userId, isAvatar, captchaToken } = req.body;

        // ==========================================
        // XÁC THỰC CLOUDFLARE TURNSTILE
        // ==========================================
        if (!isAvatar) {
            if (!captchaToken) {
                return res.status(400).json({ success: false, error: 'Thiếu mã xác thực (Captcha).' });
            }

            const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: `secret=${process.env.CAPTCHA_SECRET}&response=${captchaToken}`,
            });

            const verifyData = await verifyRes.json();

            if (!verifyData.success) {
                console.error('Turnstile verification failed:', verifyData['error-codes']);
                return res.status(400).json({ 
                    success: false, 
                    error: 'Xác thực Cloudflare Turnstile thất bại! Vui lòng thử lại.' 
                });
            }
        }
        // ==========================================
        // KẾT THÚC XÁC THỰC CAPTCHA
        // ==========================================

        // ==========================================
        // XỬ LÝ ẢNH & UPLOAD CATBOX MỚI
        // ==========================================
        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const buffer = Buffer.from(base64Data, 'base64');
        
        // 1. KIỂM TRA DUNG LƯỢNG ẢNH
        console.log(`[DEBUG] Kích thước ảnh: ${buffer.length} bytes`);
        if (buffer.length === 0) {
            throw new Error('Ảnh tải lên bị rỗng (0 bytes). Vui lòng thử chọn lại ảnh.');
        }

        const formData = new FormData();
        formData.append('reqtype', 'fileupload');
        
        // CHÚ Ý: Đã bật lại userhash. Nếu log vẫn báo lỗi "Catbox trả về chuỗi rỗng", 
        // bạn hãy thử comment (//) dòng bên dưới lại để test xem tài khoản catbox có bị khoá không.
        formData.append('userhash', '3d9a3be664059fa1c68d3d1f2'); 

        // 2. FIX LỖI NODE.JS FORMDATA
        // Trong môi trường Node.js 18+ (Vercel), dùng class File tốt hơn Blob để tránh bị thiếu dữ liệu khi gửi qua FormData
        try {
            const file = new File([buffer], 'image.jpg', { type: 'image/jpeg' });
            formData.append('fileToUpload', file);
        } catch (e) {
            // Fallback an toàn nếu Node.js server là phiên bản cũ
            const blob = new Blob([buffer], { type: 'image/jpeg' });
            formData.append('fileToUpload', blob, 'image.jpg');
        }

        console.log('[DEBUG] Bắt đầu gọi API Catbox...');
        const cbRes = await fetch('https://catbox.moe/user/api.php', {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'text/plain' 
            }
        });

        const responseText = await cbRes.text();

        // 3. XỬ LÝ CÁC LOẠI LỖI TỪ CATBOX
        if (!cbRes.ok) {
            console.error('=== [CATBOX UPLOAD ERROR - HTTP] ===');
            console.error(`Status: ${cbRes.status} ${cbRes.statusText}`);
            throw new Error('Lỗi máy chủ lưu trữ ảnh không phản hồi. Vui lòng thử lại.');
        }

        if (!responseText || responseText.trim() === '') {
            console.error('=== [CATBOX ERROR] === Catbox trả về chuỗi rỗng! (Nguyên nhân do Userhash bị chặn hoặc định dạng FormData trên server)');
            throw new Error('Máy chủ lưu trữ từ chối ảnh. Vui lòng thử lại sau.');
        }

        if (!responseText.startsWith('http')) {
            console.error('===[CATBOX UPLOAD ERROR - LOGIC] ===');
            console.error(`Expected URL, but received:`, responseText);
            throw new Error(`Lỗi máy chủ lưu trữ: ${responseText}`);
        }

        const publicUrl = responseText.trim();
        console.log(`[DEBUG] Upload Catbox thành công: ${publicUrl}`);
        // ==========================================
        // KẾT THÚC UPLOAD CATBOX
        // ==========================================

        // ==========================================
        // NẾU LÀ UPLOAD AVATAR: Lưu vào bảng profiles và dừng lại
        // ==========================================
        if (isAvatar) {
            const { error: profileErr } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', userId);
            
            if (profileErr) throw profileErr;

            // Trả về URL thẳng cho Frontend cập nhật UI
            return res.status(200).json({ success: true, url: publicUrl });
        }

        // ==========================================
        // NẾU LÀ ĐĂNG ẢNH XE: Chạy logic theo Schema MỚI
        // ==========================================
        
        // 1. Lưu "Xác Xe" vào bảng vehicles (chỉ chứa BKS và Model)
        const { error: vError } = await supabase
            .from('vehicles')
            .upsert({
                license_plate: metadata.plate,
                model: metadata.model // <-- model ở lại bảng xe
            }, { onConflict: 'license_plate' });

        if (vError) throw vError;

        // 2. Lưu "Lịch sử chuyến/Hình ảnh" vào bảng photos
        const { data: photoData, error: dbError } = await supabase
            .from('photos')
            .insert({
                url: publicUrl,
                uploader_id: userId,
                license_plate: metadata.plate,
                location: metadata.location,
                note: metadata.note,
                status: 'pending',
                camera_model: metadata.camera_model,
                exif_params: metadata.exif_params,
                taken_at: metadata.taken_at,
                // --- 3 TRƯỜNG MỚI ĐƯỢC DỜI TỪ VEHICLES SANG PHOTOS ---
                operator: metadata.operator,
                route_no: metadata.route,
                type: metadata.type
            })
            .select()
            .single();

        if (dbError) throw dbError;

        // ==========================================
        // THÔNG BÁO DISCORD
        // ==========================================
        if (process.env.DISCORD_PRIVATE_WEBHOOK_URL) {
            await fetch(process.env.DISCORD_PRIVATE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: "VBS Logger",
                    embeds:[{
                        title: "📥 ẢNH MỚI CHỜ DUYỆT (Catbox)",
                        description: `**BKS:** ${metadata.plate}\n**Máy:** ${metadata.camera_model}\n**Ngày chụp:** ${metadata.taken_at || 'Không rõ'}\n**User:** ${metadata.username}\nID: ${photoData.id}`,
                        thumbnail: { url: publicUrl },
                        color: 16776960
                    }]
                })
            });
        }

        return res.status(200).json({ success: true });

    } catch (error) {
        // In ra log server dòng lỗi chính xác
        console.error('[System Error Handler]:', error.message);
        
        // Trả về Frontend một thông báo mượt mà
        return res.status(500).json({ success: false, error: error.message || 'Lỗi hệ thống không xác định.' });
    }
}
