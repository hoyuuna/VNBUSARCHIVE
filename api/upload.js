import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { imageBase64, metadata, userId } = req.body;

  try {
    // 1. Upload ảnh lên Freeimage.host
    const apiKey = process.env.FREEIMAGE_API_KEY; 
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    
    const formData = new URLSearchParams();
    formData.append('key', apiKey);
    formData.append('source', cleanBase64);
    formData.append('format', 'json');

    const uploadRes = await fetch('https://freeimage.host/api/1/upload', {
        method: 'POST',
        body: formData
    });
    
    const uploadData = await uploadRes.json();
    
    if (uploadData.status_code !== 200) {
        throw new Error("Freeimage Upload Failed: " + (uploadData.error?.message || "Unknown"));
    }

    const imageUrl = uploadData.image.url;

    // 2. LƯU THÔNG TIN XE TRƯỚC (QUAN TRỌNG: Đảo lên trên)
    // Phải tạo xe trước thì mới có cái để tham chiếu cho ảnh
    const { error: vehicleError } = await supabase.from('vehicles').upsert({
        license_plate: metadata.plate,
        operator: metadata.operator,
        type: metadata.type,
        route_no: metadata.route,
        model: metadata.model
    }, { onConflict: 'license_plate' });

    if (vehicleError) throw new Error("Lỗi lưu xe: " + vehicleError.message);

    // 3. SAU ĐÓ MỚI LƯU ẢNH
    const { data: photo, error: photoError } = await supabase
        .from('photos')
        .insert({
            license_plate: metadata.plate,
            url: imageUrl,
            uploader_id: userId,
            location: metadata.location,
            note: metadata.note,
            status: 'pending'
        })
        .select()
        .single();

    if (photoError) throw new Error("Lỗi lưu ảnh: " + photoError.message);

    // 4. Gửi Discord
    const discordBody = {
        content: `📸 **YÊU CẦU DUYỆT ẢNH MỚI**\nUser: **${metadata.username}**`,
        embeds: [{
            title: `${metadata.plate} - ${metadata.operator}`,
            color: 16776960,
            image: { url: imageUrl },
            fields: [
                { name: "Model", value: metadata.model || "N/A", inline: true },
                { name: "Vị trí", value: metadata.location || "N/A", inline: true },
                { name: "Ghi chú", value: metadata.note || "None" }
            ],
            footer: { text: `Photo ID: ${photo.id}` }
        }],
        components: [{
            type: 1,
            components: [
                { type: 2, label: "✅ DUYỆT", style: 3, custom_id: `accept_${photo.id}` },
                { type: 2, label: "🚫 TỪ CHỐI", style: 4, custom_id: `deny_${photo.id}` }
            ]
        }]
    };

    await fetch(`https://discord.com/api/v10/channels/${process.env.DISCORD_CHANNEL_ID}/messages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(discordBody)
    });

    res.status(200).json({ success: true });

  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, error: e.message });
  }
}