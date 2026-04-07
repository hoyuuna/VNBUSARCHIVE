import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        const { imageBase64, metadata, userId, isAvatar, captchaToken } = req.body;

        // ==========================================
        // XÁC THỰC CLOUDFLARE TURNSTILE
        // ==========================================
        // SỬA Ở ĐÂY: Chỉ yêu cầu Captcha nếu KHÔNG PHẢI là up Avatar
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

        // Xử lý ảnh base64
        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const buffer = Buffer.from(base64Data, 'base64');
        const blob = new Blob([buffer], { type: 'image/jpeg' });

        const formData = new FormData();
        formData.append('reqtype', 'fileupload');
        formData.append('userhash', '3d9a3be664059fa1c68d3d1f2'); // Hash Catbox của bạn
        formData.append('fileToUpload', blob, 'image.jpg');

        const cbRes = await fetch('https://catbox.moe/user/api.php', {
            method: 'POST',
            body: formData
        });

        const publicUrl = await cbRes.text();

        if (!publicUrl.startsWith('http')) {
            throw new Error(publicUrl || 'Lỗi upload lên Catbox');
        }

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
        console.error('Upload error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
}
