export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    const { record } = req.body;
    if (!record) return res.status(400).send('No record data');

    const newData = record.new_data;
    const typeLabel = record.request_type === 'update_vehicle_info' ? 'Sửa thông tin xe' : 'Sửa lịch sử hoạt động';

    if (process.env.DISCORD_PRIVATE_WEBHOOK_URL) {
        await fetch(process.env.DISCORD_PRIVATE_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: "VBS Logger",
                embeds: [{
                    title: `📝 YÊU CẦU CHỈNH SỬA #${record.id}`,
                    color: 3447003, // Blue
                    fields: [
                        { name: "Loại yêu cầu", value: typeLabel, inline: true },
                        { name: "BKS", value: newData.license_plate || 'N/A', inline: true },
                        { name: "Đơn vị", value: newData.operator || 'N/A', inline: true },
                        { name: "Lý do/Note", value: newData.note || 'Không có' }
                    ],
                    footer: { text: "Vui lòng duyệt trên trang quản trị." },
                    timestamp: new Date().toISOString()
                }]
            })
        });
    }

    return res.status(200).json({ success: true });
}
