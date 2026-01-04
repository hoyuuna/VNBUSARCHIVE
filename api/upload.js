import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    try {
        const { imageBase64, metadata, userId } = req.body;

        // 1. Upload ảnh lên Supabase Storage
        const buffer = Buffer.from(imageBase64.split(',')[1], 'base64');
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('bus-photos')
            .upload(fileName, buffer, { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;

        const publicUrl = supabase.storage.from('bus-photos').getPublicUrl(fileName).data.publicUrl;

        // 2. Tìm hoặc Tạo Vehicle
        let vehicleId;
        const { data: existingVehicle } = await supabase
            .from('vehicles')
            .select('id')
            .eq('license_plate', metadata.plate)
            .maybeSingle();

        if (existingVehicle) {
            vehicleId = existingVehicle.id;
        } else {
            const { data: newVehicle, error: vError } = await supabase
                .from('vehicles')
                .insert({
                    license_plate: metadata.plate,
                    operator: metadata.operator,
                    type: metadata.type,
                    route_no: metadata.route,
                    model: metadata.model
                })
                .select()
                .single();
            
            if (vError) throw vError;
            vehicleId = newVehicle.id;
        }

        // 3. Insert record vào bảng photos
        const { data: photoData, error: dbError } = await supabase
            .from('photos')
            .insert({
                url: publicUrl,
                uploader_id: userId,
                license_plate: metadata.plate,
                vehicle_id: vehicleId,
                location: metadata.location,
                note: metadata.note,
                status: 'pending',
                metadata: metadata // Lưu full metadata để Admin dễ đối chiếu khi sửa
            })
            .select()
            .single();

        if (dbError) throw dbError;

        // 4. Log vào kênh Discord kín (Private Log)
        if (process.env.DISCORD_PRIVATE_WEBHOOK_URL) {
            await fetch(process.env.DISCORD_PRIVATE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: "VBS Logger",
                    embeds: [{
                        title: "📥 ẢNH MỚI CHỜ DUYỆT",
                        description: `**BKS:** ${metadata.plate}\n**User:** ${metadata.username}\nID: ${photoData.id}`,
                        thumbnail: { url: publicUrl },
                        color: 16776960 // Yellow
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
