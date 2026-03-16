import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        const { imageBase64, metadata, userId } = req.body;

        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const buffer = Buffer.from(base64Data, 'base64');
        const blob = new Blob([buffer], { type: 'image/jpeg' });

        const formData = new FormData();
        formData.append('reqtype', 'fileupload');
        formData.append('userhash', '3d9a3be664059fa1c68d3d1f2');
        formData.append('fileToUpload', blob, 'image.jpg');

        const cbRes = await fetch('https://catbox.moe/user/api.php', {
            method: 'POST',
            body: formData
        });

        const publicUrl = await cbRes.text();

        if (!publicUrl.startsWith('http')) {
            throw new Error(publicUrl || 'Lỗi upload lên Catbox');
        }

        const { error: vError } = await supabase
            .from('vehicles')
            .upsert({
                license_plate: metadata.plate,
                operator: metadata.operator,
                type: metadata.type,
                route_no: metadata.route,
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
                taken_at: metadata.taken_at // <--- ĐÃ FIX LỖI Ở ĐÂY: Thêm trường ngày chụp vào DB
            })
            .select()
            .single();

        if (dbError) throw dbError;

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
