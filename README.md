# BÍNH DẦN 1986 LIVE - Hệ thống Quản lý & Livestream Giải Pickleball

Ứng dụng quản lý giải đấu, chấm điểm trọng tài thời gian thực và trình phát livestream tích hợp bảng tỷ số truyền hình, cá nhân hóa theo phong cách **Mệnh Hỏa (Lư Trung Hỏa)** cho **CLB Bính Dần 1986 Pickleball** và **Điều lệ Giải 12 Con Giáp Cao Bằng 2026**.

## 1. Cấu trúc thư mục dễ chỉnh sửa
- `public/logo-binh-dan.jpg`: Logo chính thức của giải/CLB (bạn có thể thay ảnh khác cùng tên).
- `src/config.js`: **Nơi chỉnh sửa nhanh** tên giải đấu, tài khoản/mật khẩu Admin & Trọng tài, và cấu hình Firebase đồng bộ trực tuyến.
- `src/rules.js`: Bộ luật thi đấu & cách tính điểm/xếp hạng theo Điều lệ Giải 12 Con Giáp Cao Bằng 2026.
- `src/storage.js`: Xử lý lưu trữ dữ liệu (tự động dùng Firebase nếu có cấu hình, hoặc dùng LocalStorage nếu chưa gắn Firebase).
- `src/App.jsx`: Toàn bộ giao diện Mệnh Hỏa & phân quyền 3 cấp (Khán giả, Trọng tài, Admin).

## 2. Cách đưa lên GitHub & chạy trên tên miền riêng (`pickleball1986.click`)
1. Tạo một repository mới trên GitHub (ví dụ `binh-dan-1986-live`).
2. Giải nén toàn bộ thư mục này và tải tất cả file lên repository GitHub đó.
3. **Cách 1 (Khuyên dùng - Vercel / Netlify miễn phí & tự cấp SSL):**
   - Đăng nhập [Vercel.com](https://vercel.com) bằng tài khoản GitHub → chọn **Add New Project** → chọn repo `binh-dan-1986-live` → bấm **Deploy**.
   - Vào **Settings → Domains** của dự án trên Vercel → nhập tên miền của bạn (ví dụ `pickleball1986.click`) và trỏ bản ghi DNS (A / CNAME) theo hướng dẫn hiển thị trên Vercel.
4. **Cách 2 (GitHub Pages):**
   - Trong GitHub repo, vào **Settings → Pages** → mục **Build and deployment → Source** chọn **GitHub Actions** (đã có sẵn file `.github/workflows/deploy.yml`).
   - Nếu chạy dưới dạng `https://<ten-user>.github.io/binh-dan-1986-live/`, mở `vite.config.js` sửa `base: '/binh-dan-1986-live/'`. Nếu gắn tên miền riêng trong ô Custom Domain của GitHub Pages thì giữ nguyên `base: './'`.
