# VNBUSARCHIVE Public API v1

Tài liệu hướng dẫn tích hợp **API công khai (chỉ đọc - `GET`)** của VNBUSARCHIVE để tra cứu hình ảnh, phương tiện, tuyến xe và thống kê đã được kiểm duyệt.

---

## 1. Các gói API (Miễn phí)

VNBUSARCHIVE cung cấp 2 gói API, **cả hai đều miễn phí**:

| Thuộc tính | Công khai (`public`) | Nâng cao (`advanced`) |
| --- | --- | --- |
| Chi phí | Miễn phí | Miễn phí |
| Cách kích hoạt | Tạo và sử dụng ngay | Gửi yêu cầu xét duyệt tại `/developer` |
| Giới hạn theo phút | `30` requests / phút | **Không giới hạn** |
| Giới hạn theo ngày | `1.000` requests / ngày (`00:00 UTC`) | **Không giới hạn** |
| Giới hạn IP burst | `60` requests / phút | **Không giới hạn** |
| Số khóa hoạt động | Tối đa `1` khóa / tài khoản | Tối đa `1` khóa / tài khoản |

- **Phạm vi dữ liệu:** Chỉ đọc (`GET`), chỉ trả về dữ liệu công khai đã được duyệt (`approved`).
- **Điều kiện tạo khóa:** Tài khoản đã xác minh địa chỉ email và không ở trạng thái bị cấm.
- **Số lần tạo khóa:** Tối đa `5` lần tạo mới mỗi ngày (UTC). Việc thu hồi và tạo lại khóa mới không làm đặt lại hạn mức đã dùng trong ngày của gói **Công khai**.
- **Bộ nhớ đệm (Cache):** Kết quả hợp lệ có thể được lưu đệm tối đa `120 giây` tại Cloudflare Edge (`Cache-Control: public, max-age=60, s-maxage=120`).
- **Chính sách đình chỉ:** Nếu tài khoản sở hữu khóa bị cấm, toàn bộ API Key thuộc tài khoản sẽ bị dừng và thu hồi ngay lập tức.

---

## 2. Cách tạo & Xác thực API Key

### 2.1. Tạo khóa
1. Đăng nhập vào VNBUSARCHIVE, mở mục **API** trên thanh bên hoặc truy cập trực tiếp `https://www.vnbusarchive.io.vn/developer`.
2. Nhấn **Tạo API Key** và chọn loại khóa:
   - **Công khai:** Nhập tên khóa và nhấn **Tạo khóa** để nhận khóa ngay.
   - **Nâng cao:** Nếu tài khoản chưa được cấp quyền, điền *Tên dự án / ứng dụng* và *Mục đích sử dụng* để gửi yêu cầu xét duyệt (áp dụng cho mọi tài khoản). Sau khi quản trị viên phê duyệt, bạn có thể tạo khóa Nâng cao ngay trong hộp thoại này.
3. Sao chép và lưu lại chuỗi khóa dạng `vnba_live_...` ngay lập tức. Hệ thống chỉ lưu mã băm SHA-256 nên khóa chỉ hiển thị **một lần duy nhất**.

### 2.2. Xác thực yêu cầu
Truyền API Key qua HTTP Header `X-API-Key` (khuyến nghị) ở mọi request:

```http
X-API-Key: vnba_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Hoặc dùng header `Authorization`:

```http
Authorization: Bearer vnba_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

> Không để lộ API Key trong mã nguồn công khai phía trình duyệt (frontend) hoặc kho lưu trữ Git công khai. Nếu nghi ngờ lộ khóa, hãy nhấn **Thu hồi** ngay tại `/developer`. Toàn bộ yêu cầu dùng khóa bị thu hồi sẽ bị ngắt ngay lập tức.

---

## 3. Base URL & Danh sách Endpoints

**Base URL:**

```text
https://www.vnbusarchive.io.vn/api/v1
```

Tất cả các endpoint hỗ trợ phân trang đều nhận 2 tham số query chung:
- `page`: số trang (mặc định `1`, tối đa `1000`).
- `limit`: số bản ghi mỗi trang (mặc định `20`, tối đa `50`).

---

### 3.1. Thống kê tổng quan
`GET /api/v1/stats`

Trả về tổng số ảnh đã duyệt, tổng số phương tiện và tổng số tuyến đang có trên hệ thống.

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/stats"
```

Mẫu phản hồi:
```json
{
  "data": [
    {
      "total_photos": 20661,
      "total_vehicles": 6558,
      "total_routes": 541
    }
  ],
  "source": "VNBUSARCHIVE"
}
```

---

### 3.2. Chi tiết một ảnh đã duyệt
`GET /api/v1/photos/:id`

| Tham số đường dẫn | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | integer | Mã định danh ảnh (số nguyên dương) |

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/photos/16163"
```

Mẫu phản hồi:
```json
{
  "data": {
    "id": 16163,
    "image_url": "https://cdn.vnbusarchive.io.vn/file/...",
    "plate": "29E60343",
    "operator": "XN Xe khách Nam Hà Nội",
    "type": "bus",
    "route_no": "26",
    "borrowed_route": null,
    "model": "VinFast EB10",
    "location": "Điểm trung chuyển Bus Cầu Giấy, Hà Nội",
    "taken_at": "2026-07-25T00:00:00+00:00",
    "camera_model": "iPhone 13",
    "is_documentary": false,
    "views": 120,
    "photographer": "username",
    "created_at": "2026-08-28T03:05:25.901305+00:00",
    "page_url": "https://www.vnbusarchive.io.vn/photo/16163",
    "attribution": "username / VNBUSARCHIVE"
  }
}
```

---

### 3.3. Tra cứu phương tiện theo biển số
`GET /api/v1/vehicles/:plate?page=1&limit=20`

- `:plate`: Biển kiểm soát phương tiện (tự động chuẩn hóa, chấp nhận cả `29B19442` lẫn `29B-194.42`).
- Danh sách ảnh được sắp xếp theo thời điểm chụp (`taken_at`) mới nhất.

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/vehicles/29B19442?page=1&limit=10"
```

Mẫu phản hồi:
```json
{
  "data": {
    "vehicle": {
      "plate": "29B19442",
      "model": "Samco City M76",
      "operator": "XN Xe buýt Hà Nội",
      "type": "bus",
      "route_no": "03A"
    },
    "photos": [ ... ]
  },
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 34
  }
}
```

---

### 3.4. Tra cứu ảnh theo tuyến xe
- `GET /api/v1/routes/:route?page=1&limit=20`
- `GET /api/v1/routes/:province/:route?page=1&limit=20`

| Tham số đường dẫn | Mô tả |
| --- | --- |
| `route` | Số hiệu tuyến (VD: `01`, `03A`, `E06`). Tự động khớp cả định dạng tuyến có hậu tố tỉnh thành |
| `province` (tùy chọn) | Tên tỉnh / thành phố (cần URL-encode, VD: `H%C3%A0%20N%E1%BB%99i`) |

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/routes/01?page=1&limit=20"
```

---

### 3.5. Tìm kiếm ảnh
`GET /api/v1/search?q=<keyword>&filter=<scope>&page=1&limit=20`

| Tham số query | Bắt buộc | Mô tả |
| --- | --- | --- |
| `q` | Có | Từ khóa tìm kiếm (tối thiểu `2` ký tự) |
| `filter` | Không | Phạm vi tìm kiếm: `all` (mặc định), `plate`, `operator`, `route`, `model`, `location` |
| `page` | Không | Số trang (mặc định `1`) |
| `limit` | Không | Số kết quả mỗi trang (mặc định `20`, tối đa `50`) |

```bash
curl -H "X-API-Key: vnba_live_YOUR_KEY" \
  "https://www.vnbusarchive.io.vn/api/v1/search?q=VinFast&filter=model&limit=10"
```

Mẫu phản hồi:
```json
{
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3468
  }
}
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
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const { data, pagination } = await res.json();
console.log(pagination.total, data);
```

### Python (`requests`)
```python
import os
import requests

res = requests.get(
    "https://www.vnbusarchive.io.vn/api/v1/vehicles/29B19442",
    params={"page": 1, "limit": 10},
    headers={"X-API-Key": os.environ["VNBA_API_KEY"]},
    timeout=10,
)
res.raise_for_status()
payload = res.json()
print(payload["data"]["vehicle"], len(payload["data"]["photos"]))
```

---

## 5. Header phản hồi & Mã lỗi HTTP

Mọi phản hồi hợp lệ đều đính kèm các header theo dõi gói và hạn mức:

| Header | Ý nghĩa |
| --- | --- |
| `X-API-Tier` | Loại khóa đang dùng (`public` hoặc `advanced`) |
| `X-RateLimit-Limit-Minute` | Giới hạn request mỗi phút (`30` hoặc `unlimited`) |
| `X-RateLimit-Remaining-Minute` | Số request còn lại trong phút hiện tại (hoặc `unlimited`) |
| `X-RateLimit-Limit-Day` | Giới hạn request mỗi ngày (`1000` hoặc `unlimited`) |
| `X-RateLimit-Remaining-Day` | Số request còn lại trong ngày UTC (hoặc `unlimited`) |
| `Retry-After` | Số giây cần chờ trước khi thử lại (khi gặp mã `429`) |

Bảng mã lỗi HTTP:

| HTTP Status | Nguyên nhân |
| --- | --- |
| `400` | Tham số không hợp lệ (ID ảnh sai, biển số rỗng hoặc `q` dưới 2 ký tự) |
| `401` | Thiếu API Key, sai định dạng hoặc API Key đã bị thu hồi |
| `403` | Tài khoản sở hữu API Key đang bị cấm |
| `404` | Không tìm thấy ảnh, phương tiện hoặc endpoint không tồn tại |
| `405` | Sai phương thức HTTP (chỉ hỗ trợ `GET`) |
| `429` | Vượt quá hạn mức tần suất phút hoặc ngày (gói Công khai) |
| `500` | Lỗi truy vấn hoặc lỗi nội bộ máy chủ |
| `503` | Hệ thống hoặc API công khai đang trong chế độ bảo trì |

---

## 6. Quy định sử dụng & Ghi nguồn

- Bắt buộc ghi rõ nguồn **VNBUSARCHIVE** và tên tác giả (trường `attribution` / `photographer`) kèm liên kết về trang ảnh gốc (`page_url`) khi hiển thị lại hình ảnh.
- Dữ liệu chỉ phục vụ mục đích tra cứu, học tập và phi thương mại. Không tái phân phối thương mại, không xóa dấu bản quyền và không dùng nhiều tài khoản để lách giới hạn gói Công khai.
- Quản trị viên có quyền thu hồi khóa, gỡ quyền gói Nâng cao hoặc đình chỉ tài khoản khi phát hiện hành vi lạm dụng hoặc vi phạm điều khoản dịch vụ.
