import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            // lets you write import from "@/components/..." instead of "../../..."
            "@": path.resolve(__dirname, "./src"),
        },
    },
    server: {
        port: 5173,
        host: "0.0.0.0",   // required for Docker
        strictPort: true,
        proxy: {
            // Proxy /api/* calls to backend — avoids CORS issues in development
            "/api": {
                target: "http://backend:8000",
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ""),
            },
        },
    },
});