# TinyR URL Shortener – Frontend

TinyR Frontend là giao diện người dùng cho hệ thống rút gọn URL TinyR, xây dựng dưới dạng SPA (Single Page Application) với React. Mục tiêu tập trung vào tốc độ, UX hiện đại và thiết kế Responsive.

## Công nghệ

| Lĩnh vực          | Công nghệ           |
|------------------|---------------------|
| Framework         | React.js (Hooks)    |
| Build Tool        | Vite                |
| Styling           | Tailwind CSS        |
| Routing           | React Router DOM    |
| State Management  | Context API         |

## Kiến trúc thư mục

```
src/
├── api/ # Gọi backend
├── context/ # Phiên đăng nhập
└── src/
    ├── assets/ # Hình ảnh, icon
    ├── components/ # Thành phần giao diện
    ├── pages/ # Các trang giao diện
    └── App.jsx # Router và root component
```

## Điểm nhấn kỹ thuật

- Khách có thể rút gọn URL, sao chép link và tải mã QR.
- Tài khoản mới xác minh bằng liên kết email của Firebase.
- Phiên Firebase được gia hạn khi còn hợp lệ; khi đăng xuất cần xóa thành công phiên Firebase.
- Responsive Design với Tailwind CSS theo hướng Mobile First.

## Hướng dẫn chạy

### 1. Clone và cài đặt

Cần pnpm `12.10.1`.

```bash
git clone https://github.com/sung2708/shorten_url_ui
cd shorten_url_ui/src
pnpm install --frozen-lockfile
```
### 2. Biến môi trường
URL của backend không viết cứng trong code:

- **Dev:** `src/.env.development` (đã có sẵn) gọi `/api/v1` và proxy sang backend local `http://localhost:8080`.
  Muốn đổi cho riêng máy bạn thì tạo `src/.env.development.local`.
- **Production:** bản build được backend Go phục vụ trên cùng domain với API, nên `src/.env.production`
  dùng đường dẫn tương đối `/api/v1`, không cần URL nào. Xem README của backend (mục 5) để build và deploy.

- **Render preview và Vercel:** Bản standalone dùng cho preview và có `noindex`. SEO song ngữ dùng bản build cùng Go backend với `PUBLIC_BASE_URL`. Khi triển khai riêng frontend, chọn thư mục `src` và chạy `pnpm build --mode standalone`. Đặt `VITE_API_BASE_URL` thành URL HTTPS của backend kèm `/api/v1`. Thêm origin frontend vào `CORS_ALLOWED_ORIGINS` của backend tương ứng. Với preview, dùng backend staging. Nếu site đã tồn tại, cập nhật biến trong dashboard rồi build lại.

Xem `src/.env.example`.

### 3. Chạy ứng dụng
```bash
pnpm dev
```
Project by **sung2708**
