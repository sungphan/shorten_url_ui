import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// All API URLs come from env files / the hosting dashboard, never from code:
//   VITE_API_BASE_URL  where the app sends API calls (required for builds)
//   VITE_PROXY_TARGET  where `pnpm dev` forwards /api/v1 (dev only, optional)
//   SITE_URL           public origin, for absolute share-image URLs (optional)
// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
    const env = loadEnv(mode, process.cwd(), "");

    if (command === "build" && !env.VITE_API_BASE_URL) {
        throw new Error(
            "VITE_API_BASE_URL is not set. It normally comes from .env.production (/api/v1); " +
            "see .env.example.",
        );
    }

    // Link-preview crawlers need an absolute og:image URL; without SITE_URL the
    // tag stays relative, which most of them still resolve against the page.
    const siteUrl = (env.SITE_URL || "").replace(/\/+$/, "");
    const siteUrlPlugin = {
        name: "site-url",
        transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl),
    };

    const target = env.VITE_PROXY_TARGET;
    return {
        plugins: [react(), tailwindcss(), siteUrlPlugin],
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
