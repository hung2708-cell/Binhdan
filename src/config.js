// =========================================================================
// FILE CẤU HÌNH TRUNG TÂM - BÍNH DẦN 1986 LIVE
// Bạn có thể chỉnh sửa tài khoản, thông tin giải đấu và Firebase tại đây!
// =========================================================================

export const BRAND_CONFIG = {
  clubName: "BÍNH DẦN 1986 PICKLEBALL",
  shortName: "BÍNH DẦN 1986",
  slogan: "Lư Trung Hỏa • Bản Lĩnh Mãnh Hổ",
  logoUrl: "./logo-binh-dan.jpg", // Đặt ảnh logo trong thư mục public/
  defaultTournamentName: "GIẢI PICKLEBALL 12 CON GIÁP CAO BẰNG 2026",
  location: "Cao Bằng",
  decisionRef: "Quyết định số 494/QĐ-TDTTVN ngày 26/5/2025 của Cục TDTT Việt Nam"
};

// Danh sách tài khoản đăng nhập (Đổi mật khẩu tại đây trước khi đưa lên mạng)
export const AUTH_ACCOUNTS = [
  {
    username: "admin1986",
    password: "1986@Admin",
    role: "admin",
    displayName: "Admin Tổng BTC (1986)"
  },
  {
    username: "trongtai1",
    password: "1986@Ref1",
    role: "referee",
    displayName: "Trọng Tài Sân 1"
  },
  {
    username: "trongtai2",
    password: "1986@Ref2",
    role: "referee",
    displayName: "Trọng Tài Sân 2"
  }
];

// Cấu hình Firebase Realtime Database (Tùy chọn: điền thông tin project Firebase của bạn
// để Trọng tài bấm điểm trên điện thoại và Khán giả xem trực tiếp trên mọi thiết bị).
// Nếu để trống apiKey, web sẽ tự động chạy ở chế độ lưu trên trình duyệt (LocalStorage).
export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  databaseURL: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};
