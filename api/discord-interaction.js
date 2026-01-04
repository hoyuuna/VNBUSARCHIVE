import { verifyKey } from 'discord-interactions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    // 1. Xác thực Request
    const signature = req.headers['x-signature-ed25519'];
    const timestamp = req.headers['x-signature-timestamp'];
    const rawBody = JSON.stringify(req.body);

    const isValid = verifyKey(rawBody, signature, timestamp, process.env.DISCORD_PUBLIC_KEY);
    if (!isValid) return res.status(401).send('Bad Request Signature');

    const { type, data, member, message } = req.body; // Lấy thêm 'message' để tái sử dụng thông tin ảnh

    // 2. Ping Pong
    if (type === 1) return res.json({ type: 1 });

    // 3. Xử lý bấm nút
    if (type === 3) {
        try {
            // --- CHECK QUYỀN (ROLE) ---
            const userRoles = member.roles || [];
            const requiredRole = process.env.DISCORD_ADMIN_ROLE_ID;

            if (requiredRole && !userRoles.includes(requiredRole)) {
                return res.json({
                    type: 4,
                    data: { content: "⛔ **Bạn không có quyền duyệt ảnh này!**", flags: 64 }
                });
            }
            // ---------------------------

            const customId = data.custom_id;
            const [action, photoId] = customId.split('_');

            if (action === 'accept') {
                // A. Cập nhật Database
                const { error } = await supabase
                    .from('photos')
                    .update({ status: 'approved' })
                    .eq('id', photoId);

                if (error) throw error;

                // B. Gửi thông báo ra kênh công khai (TÍNH NĂNG MỚI)
                if (process.env.DISCORD_PUBLIC_CHANNEL_ID) {
                    // Lấy thông tin từ tin nhắn gốc của Admin để đỡ phải query lại DB
                    const originalEmbed = message.embeds[0]; 

                    await fetch(`https://discord.com/api/v10/channels/${process.env.DISCORD_PUBLIC_CHANNEL_ID}/messages`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            content: "🖼️ **CÓ ẢNH MỚI ĐƯỢC ĐĂNG!**",
                            embeds: [{
                                title: originalEmbed.title, // Giữ nguyên tiêu đề (BKS - Nhà xe)
                                image: originalEmbed.image, // Giữ nguyên ảnh
                                color: 5763719, // Màu xanh lá (Green)
                                fields: originalEmbed.fields, // Giữ nguyên thông tin (Model, Vị trí...)
                                footer: { text: "Xem chi tiết và lịch sử xe tại Website Vietnam Bus Spotter" }
                            }]
                        })
                    });
                }

                // C. Phản hồi lại Admin (Xóa nút duyệt)
                return res.json({
                    type: 7,
                    data: {
                        content: `✅ **ĐÃ DUYỆT ẢNH #${photoId}**\nNgười duyệt: <@${member.user.id}>`,
                        components: [],
                        embeds: [] // Xóa ảnh ở kênh Admin cho gọn
                    }
                });
            } 
            
            else if (action === 'deny') {
                const { error } = await supabase
                    .from('photos')
                    .update({ status: 'denied' })
                    .eq('id', photoId);

                if (error) throw error;

                return res.json({
                    type: 7,
                    data: {
                        content: `🚫 **ĐÃ TỪ CHỐI ẢNH #${photoId}**\nNgười xử lý: <@${member.user.id}>`,
                        components: [],
                        embeds: []
                    }
                });
            }

        } catch (err) {
            console.error("Discord Error:", err);
            return res.json({
                type: 4,
                data: { content: `❌ Lỗi xử lý: ${err.message}`, flags: 64 }
            });
        }
    }

    return res.status(404).send('Unknown command');
}