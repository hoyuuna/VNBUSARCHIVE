// api/notify-edit.js
export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    const { record } = req.body; // Dữ liệu Supabase gửi sang
    
    if (!record) return res.status(400).send('No record data');

    // Parse dữ liệu
    const newData = record.new_data;
    const typeLabel = record.request_type === 'update_vehicle_info' ? 'Sửa thông tin xe' : 'Sửa lịch sử hoạt động';
    
    // Tạo nội dung tin nhắn Discord
    const embed = {
        title: `📝 YÊU CẦU CHỈNH SỬA #${record.id}`,
        color: 16776960, // Màu vàng
        fields: [
            { name: "Loại yêu cầu", value: typeLabel, inline: true },
            { name: "Biển kiểm soát", value: newData.license_plate || 'N/A', inline: true },
            { name: "Đơn vị vận hành", value: newData.operator || 'N/A', inline: true },
            { name: "Tuyến / Route", value: newData.route || 'N/A', inline: true },
            { name: "Ghi chú/Lý do", value: newData.note || 'Không có' }
        ],
        footer: { text: `Request ID: ${record.id} • Target ID: ${record.target_id}` },
        timestamp: new Date().toISOString()
    };

    // Body gửi sang Discord webhook (chứa Embed + Components/Buttons)
    const discordBody = {
        username: "VBS Editor Bot",
        embeds: [embed],
        components: [
            {
                type: 1,
                components: [
                    {
                        type: 2,
                        label: "ĐỒNG Ý SỬA",
                        style: 3, // Màu xanh lá
                        custom_id: `approve-req_${record.id}` // Khớp với logic interaction.js
                    },
                    {
                        type: 2,
                        label: "TỪ CHỐI",
                        style: 4, // Màu đỏ
                        custom_id: `deny-req_${record.id}`
                    }
                ]
            }
        ]
    };

    // Gửi sang kênh Admin (Dùng Webhook URL riêng của kênh Admin hoặc Bot Token)
    // Cách 1: Dùng Webhook URL (Nhanh, dễ cấu hình)
    if (process.env.DISCORD_ADMIN_WEBHOOK_URL) {
        await fetch(process.env.DISCORD_ADMIN_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(discordBody)
        });
    } 
    // Cách 2: Dùng Bot Token (Nếu muốn gửi vào kênh cụ thể bằng ID)
    else if (process.env.DISCORD_ADMIN_CHANNEL_ID) {
        await fetch(`https://discord.com/api/v10/channels/${process.env.DISCORD_ADMIN_CHANNEL_ID}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(discordBody)
        });
    }

    return res.status(200).json({ success: true });
}
