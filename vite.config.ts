import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Dev proxy (decisions/0008): the SPA calls same-origin /api and /auth, and
// Vite forwards them to the Go server so the session cookie stays first-party
// and SameSite=Lax works locally. Override the target with YIV_API_TARGET.
const apiTarget = process.env.YIV_API_TARGET ?? "http://localhost:8080";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target: apiTarget, changeOrigin: true },
      "/auth": { target: apiTarget, changeOrigin: true },
    },
  },
});
