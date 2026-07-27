import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [tailwindcss(), vue()],
  // Desktop 5173, Biznes 5174, App esa doim 5175 da ishlaydi —
  // uchtasini bir vaqtda ochib turish uchun.
  server: { port: 5175 },
  preview: { port: 5175 },
});
