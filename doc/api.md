# VNBUSARCHIVE Public API v1

Tài liệu hướng dẫn sử dụng Public API chỉ đọc (`GET`) của VNBUSARCHIVE để tra cứu ảnh, phương tiện, tuyến xe và thống kê đã được kiểm duyệt.

---

## 1. Giới hạn & Điều kiện sử dụng

- **Phạm vi dữ liệu:** Chỉ đọc (`GET`), chỉ trả về dữ liệu công khai có trạng thái `approved`.
- **Điều kiện tạo API Key:** Tài khoản đã xác minh địa chỉ email và không ở trạng thái bị cấm.
- **Số lượng Key:** Tối đa **1 API Key** đang hoạt động cho mỗi tài khoản.
- **Giới hạn tần suất (Rate Limit):**
  - **30 requests / phút** trên mỗi API Key.
  - **1.000 requests / ngày** trên mỗi API Key (đặt lại vào `00:00 UTC`).
  - **60 requests / phút** trên mỗi địa chỉ IP.
- **Bộ nhớ đệm (Cache):** Kết quả có thể được lưu đệm tối đa `120 giây` tại Cloudflare Edge.

---

## 2. Cách tạo & Xác thực API Key

1. Đăng nhập vào VNBUSARCHIVE, chọn mục **API** (ngay dưới nút **Cài đặt** trên thanh bên) hoặc truy cập trực tiếp `https://www.vnbusarchive.io.vn/developer`.
2. Nhập tên gợi nhớ và chọn **Tạo API Key**.
3. Sao chép và lưu lại chuỗi khóa dạng `vnba_live_...` ngay lập tức. Khóa chỉ hiển thị **một lần duy nhất** vì hệ thống chỉ lưu mã băm SHA-256.

Gửi API Key trong HTTP Header ở mọi request:

```http
X-API-Key: vnba_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Hoặc dùng header `Authorization`:

```http
Authorization: Bearer vnba_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 3. Danh sách Endpoints

Base URL:

```text
https://www.vnbusarchive.io.vn/api/v1
```

### 3.1. Thống kê tổng quan
`GET /api/v1/stats`

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/stats"
```

### 3.2. Chi tiết 1 ảnh đã duyệt
`GET /api/v1/photos/:id`

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/photos/1234"
```

Mẫu phản hồi:
```json
{
  "data": {
    "id": 1234,
    "image_url": "https://cdn.vnbusarchive.io.vn/file/...",
    "plate": "51B-123.45",
    "operator": "Samco",
    "type": "bus",
    "route_no": "01",
    "borrowed_route": null,
    "model": "Samco City",
    "location": "TP. Hồ Chí Minh",
    "taken_at": "2026-05-01",
    "camera_model": null,
    "is_documentary": false,
    "views": 120,
    "likes_count": 8,
    "photographer": "username",
    "created_at": "2026-05-01T10:00:00.000Z",
    "page_url": "https://www.vnbusarchive.io.vn/photo/1234",
    "attribution": "username / VNBUSARCHIVE"
  }
}
```

### 3.3. Tra cứu phương tiện theo biển số
`GET /api/v1/vehicles/:plate?page=1&limit=20`

- `page`: số trang (mặc định `1`).
- `limit`: số ảnh mỗi trang (mặc định `20`, tối đa `50`).

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/vehicles/51B-123.45?limit=20&page=1"
```

### 3.4. Tra cứu ảnh theo tuyến xe
- `GET /api/v1/routes/:route?page=1&limit=20`
- `GET /api/v1/routes/:province/:route?page=1&limit=20`

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/routes/01?limit=20&page=1"
```

### 3.5. Tìm kiếm ảnh
`GET /api/v1/search?q=<keyword>&filter=<scope>&page=1&limit=20`

- `q` (bắt buộc): từ khóa tối thiểu `2` ký tự.
- `filter` (tùy chọn): `all` (mặc định), `plate`, `operator`, `route`, `location`.
- `page`: số trang (mặc định `1`).
- `limit`: số kết quả mỗi trang (mặc định `20`, tối đa `50`).

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/search?q=51B&filter=plate&limit=10"
```

---

## 4. Ví dụ tích hợp

### JavaScript (`fetch`)
```js
const res = await fetch('https://www.vnbusarchive.io.vn/api/v1/search?q=51B&filter=plate&limit=10', {
  headers: {
    'X-API-Key': process.env.VNBA_API_KEY
  }
});
const json = await res.json();
console.log(json.data);
```

### Python (`requests`)
```python
import os
import requests

res = requests.get(
    "https://www.vnbusarchive.io.vn/api/v1/vehicles/51B-123.45",
    headers={"X-API-Key": os.environ["VNBA_API_KEY"]},
    timeout=10,
)
res.raise_for_status()
print(res.json()["data"])
```

---

## 5. Header giới hạn tần suất & Mã lỗi HTTP

Mọi phản hồi hợp lệ đều đính kèm các header theo dõi hạn mức:

| Header | Ý nghĩa |
| --- | --- |
| `X-RateLimit-Limit-Minute` | Giới hạn request mỗi phút (`30`) |
| `X-RateLimit-Remaining-Minute` | Số request còn lại trong phút hiện tại |
| `X-RateLimit-Limit-Day` | Giới hạn request mỗi ngày (`1000`) |
| `X-RateLimit-Remaining-Day` | Số request còn lại trong ngày (UTC) |
| `Retry-After` | Số giây cần chờ khi gặp mã `429` |

Mã lỗi thường gặp:

| HTTP Status | Nguyên nhân |
| --- | --- |
| `400` | Tham số không hợp lệ (ID sai, `q` dưới 2 ký tự) |
| `401` | Thiếu API Key hoặc API Key không hợp lệ / đã bị thu hồi |
| `403` | Tài khoản sở hữu API Key đang bị cấm |
| `404` | Không tìm thấy tài nguyên hoặc endpoint không tồn tại |
| `405` | Sai phương thức HTTP (chỉ hỗ trợ `GET`) |
| `429` | Vượt quá hạn mức phút hoặc ngày |

---

## 6. Quy định sử dụng & Ghi nguồn

- Bắt buộc ghi rõ nguồn **VNBUSARCHIVE** và tên tác giả (`attribution` / `photographer`) khi hiển thị lại hình ảnh.
- Không sử dụng API để cào dữ liệu hàng loạt, đăng tải lại thương mại hoặc vượt giới hạn tần suất bằng nhiều tài khoản.
- API Key vi phạm quy định có thể bị thu hồi hoặc khóa tài khoản mà không cần báo trước.
