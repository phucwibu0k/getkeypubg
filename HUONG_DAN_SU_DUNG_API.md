# Hướng dẫn API tạo link Vượt Link

Gửi yêu cầu **GET** theo mẫu:

```text
https://vuotlink.hnmod.top/api?api=TOKEN&url=URLxx
```

| Tham số | Mô tả | Bắt buộc |
| --- | --- | --- |
| `api` | Token của hồ sơ muốn sử dụng | Có |
| `url` | URL gốc cần rút gọn, được mã hóa khi ghép vào query | Có |

Token tự xác định hồ sơ và tài khoản. Không cần header Authorization, body JSON, cookie, `profile_code` hoặc `alias`. Mã link tự sinh gồm **6 ký tự chữ hoa, chữ thường và số**, phân biệt hoa/thường.

**Ví dụ:**

```text
https://vuotlink.hnmod.top/api?api=TOKEN&url=https://domain.com
```

Dùng `URLSearchParams`, `http_build_query` hoặc cURL `--data-urlencode` để mã hóa URL một lần, tránh mất các phần chứa `&` hoặc `#`. URL gốc phải là HTTP/HTTPS công khai.

**Thành công — HTTP 200:**

```json
{
  "status": "success",
  "shortenedUrl": "https://vuotlink.hnmod.top/K7mP2x"
}
```

Lấy `shortenedUrl` để sử dụng. Gọi lại cùng URL với cùng phiên bản hồ sơ sẽ nhận lại cùng link.

**Khi lỗi:**

```json
{
  "status": "error",
  "message": "UNAUTHORIZED"
}
```

| HTTP | `message` | Ý nghĩa |
| --- | --- | --- |
| 400 | `INVALID_URL` | Thiếu hoặc sai URL |
| 401 | `UNAUTHORIZED` | Token thiếu, sai, đã cấp lại, bị khóa hoặc tài khoản bị khóa |
| 403 | `ACCOUNT_DISABLED` | Tài khoản bị khóa trong lúc xử lý |
| 404 | `PROFILE_NOT_FOUND` | Hồ sơ không có cấu hình hợp lệ |
| 405 | `METHOD_NOT_ALLOWED` | Phải gọi bằng GET |
| 409 | `LINK_DISABLED` | Link đã vô hiệu hóa, không tự bật lại |
| 500 | `INTERNAL_ERROR` | Lỗi server |
| 503 | `SHORT_CODE_BUSY` | Chưa cấp được mã link; thử lại sau |

Giữ kín token; tránh chia sẻ hoặc ghi log URL gọi API chứa token thật. Chi tiết kỹ thuật: [docs/API.md](docs/API.md).
