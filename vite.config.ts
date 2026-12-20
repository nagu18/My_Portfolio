import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem,key,cer}", "**/.certs/**", "**/.git/**"],
    },
  },
  build: {
    rollupOptions: {
      input: {
        portfolio: "index.html",
      },
    },
  },
  resolve: { dedupe: ["three"] },
  optimizeDeps: { exclude: ["three"] },
});
