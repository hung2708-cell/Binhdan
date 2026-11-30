import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Nếu deploy lên GitHub Pages dạng https://<user>.github.io/<ten-repo>/
// hãy đổi base thành '/<ten-repo>/' (ví dụ: '/binh-dan-1986-live/').
// Nếu dùng tên miền riêng (pickleball1986.click) hoặc Vercel/Netlify, giữ nguyên './' hoặc '/'.
export default defineConfig({
  plugins: [react()],
  base: './Binhdan',
})
