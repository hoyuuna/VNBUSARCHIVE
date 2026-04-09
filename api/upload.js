import { createClient } from '@supabase/supabase-js';

// Tên bucket mặc định trên Supabase
const SUPABASE_BUCKET_NAME = 'images'; 

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        // ==========================================
        // 1. XÁC THỰC BẢO MẬT BẰNG TOKEN (RLS - Dùng ANON KEY)
        // ==========================================
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ success: false, error: 'Chưa xác thực. Thiếu Token đăng nhập từ Client.' });
        }

        // Khởi tạo client BÊN TRONG handler để gán Token của user thực hiện request
        const supabase = createClient(
            process.env.SUPABASE_URL, 
            process.env.SUPABASE_KEY,
            {
                global: {
                    headers: {
                        Authorization: authHeader
                    }
                }
            }
        );

        const { imageBase64, metadata, userId, isAvatar, captchaToken } = req.body;

        // ==========================================
        // 2. XÁC THỰC CLOUDFLARE TURNSTILE (Bỏ qua nếu là đổi Avatar)
        // ==========================================
        if (!isAvatar) {
            if (!captchaToken) {
                return res.status(400).json({ success: false, error: 'Thiếu mã xác thực (Captcha).' });
            }

            const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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
        // 3. XỬ LÝ ẢNH BASE64 & SÁT KHUẨN BỘ NHỚ
        // ==========================================
        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const buffer = Buffer.from(base64Data, 'base64');
        
        console.log(`[DEBUG] Kích thước ảnh gốc: ${buffer.length} bytes`);
        if (buffer.length === 0) {
            throw new Error('Ảnh tải lên bị rỗng (0 bytes). Vui lòng thử chọn lại ảnh.');
        }

        const cleanArrayBuffer = buffer.buffer.slice(
            buffer.byteOffset, 
            buffer.byteOffset + buffer.byteLength
        );

        let publicUrl = '';

        // ==========================================
        // 4. ƯU TIÊN 1: UPLOAD LÊN CATBOX & KIỂM TRA LINK ẢO
        // ==========================================
        try {
            console.log('[DEBUG] Bắt đầu gọi API Catbox...');
            const formData = new FormData();
            formData.append('reqtype', 'fileupload');
            formData.append('userhash', '3d9a3be664059fa1c68d3d1f2'); // Mã userhash Catbox

            const blob = new Blob([cleanArrayBuffer], { type: 'image/jpeg' });
            formData.append('fileToUpload', blob, 'image.jpg');

            const cbRes = await fetch('https://catbox.moe/user/api.php', {
                method: 'POST',
                body: formData,
                headers: { 'Accept': 'text/plain' }
            });

            const responseText = await cbRes.text();

            if (!cbRes.ok) throw new Error(`Catbox HTTP Status: ${cbRes.status} ${cbRes.statusText}`);
            if (!responseText || responseText.trim() === '') throw new Error('Catbox trả về chuỗi rỗng');
            if (!responseText.startsWith('http')) throw new Error(`Catbox Logic Error: ${responseText}`);

            publicUrl = responseText.trim();
            console.log(`[DEBUG] Catbox đã trả về link: ${publicUrl}. Đang kiểm tra link ảo...`);

            // ---> THÊM MỚI: BẮT QUẢ TANG CATBOX <---
            // Dùng method HEAD để Ping thử xem ảnh có thật sự tồn tại trên Server Catbox không
            const checkPing = await fetch(publicUrl, { method: 'HEAD' });
            if (!checkPing.ok) {
                // Nếu Catbox trả link nhưng ping lỗi (404, 502), ném lỗi để chạy sang Supabase Fallback
                throw new Error(`Catbox sinh link ảo (HTTP ${checkPing.status}). Ép chuyển sang Fallback!`);
            }

            console.log(`[DEBUG] Link Catbox xịn (Sống 100%): ${publicUrl}`);

        } catch (catboxError) {
            console.error('===[CATBOX LỖI HOẶC TRẢ LINK ẢO - CHUYỂN SANG SUPABASE] ===');
            console.error('Chi tiết:', catboxError.message);

            // ==========================================
            // 5. FALLBACK: UPLOAD LÊN SUPABASE STORAGE
            // ==========================================
            try {
                const uniqueId = Math.round(Math.random() * 1e9);
                const folder = isAvatar ? 'avatars' : 'vehicles';
                const fileName = `${folder}/${Date.now()}-${uniqueId}.jpg`;

                console.log(`[DEBUG] Bắt đầu Upload lên Supabase Storage... (${fileName})`);

                const { data: storageData, error: storageError } = await supabase.storage
                    .from(SUPABASE_BUCKET_NAME)
                    .upload(fileName, cleanArrayBuffer, {
                        contentType: 'image/jpeg',
                        upsert: false
                    });

                if (storageError) throw storageError;

                const { data: publicUrlData } = supabase.storage
                    .from(SUPABASE_BUCKET_NAME)
                    .getPublicUrl(fileName);

                publicUrl = publicUrlData.publicUrl;
                console.log(`[DEBUG] Upload Supabase Storage (Fallback) thành công: ${publicUrl}`);

            } catch (supabaseError) {
                console.error('=== [SUPABASE STORAGE UPLOAD CŨNG LỖI] ===');
                console.error(supabaseError);
                throw new Error('Máy chủ lưu trữ ảnh đang bảo trì. Cả Catbox và hệ thống dự phòng đều không phản hồi.');
            }
        }

        // ==========================================
        // 6. NẾU LÀ UPLOAD AVATAR: Lưu DB và dừng lại
        // ==========================================
        if (isAvatar) {
            const { error: profileErr } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', userId);
            
            if (profileErr) throw profileErr;

            // TRẢ VỀ CHO FRONTEND (Lúc này chắc chắn 100% publicUrl là link sống)
            return res.status(200).json({ success: true, url: publicUrl });
        }

        // ==========================================
        // 7. NẾU LÀ ĐĂNG ẢNH XE: Chạy logic DB Schema
        // ==========================================
        const { error: vError } = await supabase
            .from('vehicles')
            .upsert({
                license_plate: metadata.plate,
                model: metadata.model
            }, { onConflict: 'license_plate' });

        if (vError) throw vError;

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
                operator: metadata.operator,
                route_no: metadata.route,
                type: metadata.type
            })
            .select()
            .single();

        if (dbError) throw dbError;

        // ==========================================
        // 8. THÔNG BÁO DISCORD
        // ==========================================
        if (process.env.DISCORD_PRIVATE_WEBHOOK_URL) {
            const isFallback = publicUrl.includes('supabase'); 
            const sourceText = isFallback ? '(Dự phòng Supabase)' : '(Catbox)';

            fetch(process.env.DISCORD_PRIVATE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: "VBS Logger",
                    embeds:[{
                        title: `📥 ẢNH MỚI CHỜ DUYỆT ${sourceText}`,
                        description: `**BKS:** ${metadata.plate}\n**Máy:** ${metadata.camera_model}\n**Ngày chụp:** ${metadata.taken_at || 'Không rõ'}\n**User:** ${metadata.username}\nID: ${photoData.id}`,
                        thumbnail: { url: publicUrl },
                        color: isFallback ? 15158332 : 16776960 
                    }]
                })
            }).catch(e => console.error('Lỗi gửi Discord:', e)); // Bỏ await để ko block luồng trả về
        }

        // TRẢ VỀ CHO FRONTEND (Lúc này chắc chắn 100% publicUrl là link sống)
        return res.status(200).json({ success: true, url: publicUrl });

    } catch (error) {
        console.error('[System Error Handler]:', error.message);
        return res.status(500).json({ success: false, error: error.message || 'Lỗi hệ thống không xác định.' });
    }
}
