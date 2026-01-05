import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        const { imageBase64, metadata, userId } = req.body;

        // 1. Upload ảnh lên Freeimage.host API
        const formData = new URLSearchParams();
        formData.append('key', process.env.FREEIMAGE_API_KEY);
        formData.append('action', 'upload');
        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        formData.append('source', base64Data);
        formData.append('format', 'json');

        const fiRes = await fetch('https://freeimage.host/api/1/upload', {
            method: 'POST',
            body: formData
        });

        const fiData = await fiRes.json();

        if (fiData.status_code !== 200) {
            throw new Error(fiData.error?.message || 'Lỗi upload lên Freeimage.host');
        }

        const publicUrl = fiData.image.url;

        // 2. Insert/Update Vehicle (Theo schema: license_plate là PK)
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

        // 3. Insert Photo (Theo schema: không có metadata, không có vehicle_id)
        const { data: photoData, error: dbError } = await supabase
            .from('photos')
            .insert({
                url: publicUrl,
                uploader_id: userId,
                license_plate: metadata.plate,
                location: metadata.location,
                note: metadata.note,
                status: 'pending'
            })
            .select()
            .single();

        if (dbError) throw dbError;

        // 4. Discord Log
        if (process.env.DISCORD_PRIVATE_WEBHOOK_URL) {
            await fetch(process.env.DISCORD_PRIVATE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: "VBS Logger",
                    embeds: [{
                        title: "📥 ẢNH MỚI CHỜ DUYỆT (Freeimage)",
                        description: `**BKS:** ${metadata.plate}\n**User:** ${metadata.username}\nID: ${photoData.id}`,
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
