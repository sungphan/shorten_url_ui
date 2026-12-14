import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// All API URLs come from env files / the hosting dashboard, never from code:
//   VITE_API_BASE_URL  where the app sends API calls (required for builds)
//   VITE_PROXY_TARGET  where `pnpm dev` forwards /api/v1 (dev only, optional)
// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
    const env = loadEnv(mode, process.cwd(), "");

    if (mode === "standalone") {
        const raw = env.VITE_API_BASE_URL;
        const url = URL.parse(raw);
        if (url?.protocol !== "https:" || !/^https:\/\/[^/?#@\\\s]+\/api\/v1\/?$/.test(raw)) {
            throw new Error("Set VITE_API_BASE_URL to the HTTPS backend URL ending in /api/v1 for standalone hosting.");
        }
    }

    if (command === "build" && !env.VITE_API_BASE_URL) {
        throw new Error(
            "VITE_API_BASE_URL is not set. It normally comes from .env.production (/api/v1); " +
            "see .env.example.",
        );
    }

    const target = env.VITE_PROXY_TARGET;
    const siteUrl = (env.SITE_URL || "").replace(/\/+$/, "");
    return {
        plugins: [react(), tailwindcss(), { name: "site-url", transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl) }],
        server: target
            ? {
                proxy: {
                    "/api/v1": {
                        target,
                        changeOrigin: true,
                        secure: target.startsWith("https://"),
                    },
                },
            }
            : {},
    };
});
