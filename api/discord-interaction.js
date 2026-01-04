import { verifyKey } from 'discord-interactions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    // 1. Xác thực Request từ Discord
    const signature = req.headers['x-signature-ed25519'];
    const timestamp = req.headers['x-signature-timestamp'];
    const rawBody = JSON.stringify(req.body);

    const isValid = verifyKey(rawBody, signature, timestamp, process.env.DISCORD_PUBLIC_KEY);
    if (!isValid) return res.status(401).send('Bad Request Signature');

    const { type, data, member, message } = req.body;

    // 2. Ping Pong (Discord Health Check)
    if (type === 1) return res.json({ type: 1 });

    // 3. Xử lý bấm nút (Component Interaction)
    if (type === 3) {
        try {
            // --- CHECK QUYỀN (ROLE) ---
            const userRoles = member.roles || [];
            const requiredRole = process.env.DISCORD_ADMIN_ROLE_ID;

            if (requiredRole && !userRoles.includes(requiredRole)) {
                return res.json({
                    type: 4,
                    data: { content: "⛔ **Bạn không có quyền thực hiện hành động này!**", flags: 64 }
                });
            }
            // ---------------------------

            const customId = data.custom_id;
            // customId format: action_id (VD: accept_123, deny_456, approve-req_789, deny-req_789)
            const [action, targetId] = customId.split('_');

            // === LOGIC CŨ: DUYỆT ẢNH ===
            if (action === 'accept') {
                const { error } = await supabase
                    .from('photos')
                    .update({ status: 'approved' })
                    .eq('id', targetId);

                if (error) throw error;

                // Gửi thông báo ra kênh công khai
                if (process.env.DISCORD_PUBLIC_CHANNEL_ID) {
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
                                title: originalEmbed.title,
                                image: originalEmbed.image,
                                color: 5763719,
                                fields: originalEmbed.fields,
                                footer: { text: "Xem chi tiết tại Website Vietnam Bus Spotter" }
                            }]
                        })
                    });
                }

                return res.json({
                    type: 7,
                    data: {
                        content: `✅ **ĐÃ DUYỆT ẢNH #${targetId}**\nNgười duyệt: <@${member.user.id}>`,
                        components: [],
                        embeds: []
                    }
                });
            } 
            
            else if (action === 'deny') {
                const { error } = await supabase
                    .from('photos')
                    .update({ status: 'denied' })
                    .eq('id', targetId);

                if (error) throw error;

                return res.json({
                    type: 7,
                    data: {
                        content: `🚫 **ĐÃ TỪ CHỐI ẢNH #${targetId}**\nNgười xử lý: <@${member.user.id}>`,
                        components: [],
                        embeds: []
                    }
                });
            }

            // === LOGIC MỚI: DUYỆT YÊU CẦU CHỈNH SỬA (EDIT REQUEST) ===
            // Button ID dự kiến: approve-req_{requestId} hoặc deny-req_{requestId}
            
            else if (action === 'approve-req') {
                // 1. Lấy thông tin yêu cầu từ DB
                const { data: reqData, error: fetchErr } = await supabase
                    .from('edit_requests')
                    .select('*')
                    .eq('id', targetId)
                    .single();

                if (fetchErr || !reqData) throw new Error("Không tìm thấy yêu cầu chỉnh sửa.");

                const newData = reqData.new_data;

                // 2. Thực hiện cập nhật dựa trên loại yêu cầu
                if (reqData.request_type === 'update_vehicle_info') {
                    // Cập nhật bảng Vehicles
                    await supabase.from('vehicles').update({
                        operator: newData.operator,
                        type: newData.type,
                        model: newData.model,
                        route_no: newData.route // Map 'route' từ form vào cột 'route_no' trong DB
                    }).eq('id', reqData.target_id);

                    // Cập nhật Note của ảnh (nếu có thay đổi)
                    if (reqData.photo_id && newData.note) {
                        await supabase.from('photos').update({
                            note: newData.note
                        }).eq('id', reqData.photo_id);
                    }
                } 
                else if (reqData.request_type === 'update_history') {
                    // Cập nhật bảng Vehicle History
                    await supabase.from('vehicle_history').update({
                        license_plate: newData.license_plate,
                        operator: newData.operator,
                        route: newData.route,
                        note: newData.note
                    }).eq('id', reqData.target_id);
                }

                // 3. Đánh dấu yêu cầu là đã duyệt
                await supabase.from('edit_requests').update({ status: 'approved' }).eq('id', targetId);

                return res.json({
                    type: 7,
                    data: {
                        content: `✅ **ĐÃ DUYỆT YÊU CẦU SỬA #${targetId}**\nNgười duyệt: <@${member.user.id}>`,
                        components: []
                    }
                });
            }

            else if (action === 'deny-req') {
                // Đánh dấu yêu cầu là bị từ chối
                await supabase.from('edit_requests').update({ status: 'denied' }).eq('id', targetId);

                return res.json({
                    type: 7,
                    data: {
                        content: `🚫 **ĐÃ TỪ CHỐI YÊU CẦU SỬA #${targetId}**\nNgười xử lý: <@${member.user.id}>`,
                        components: []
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
