import { readFileSync } from "node:fs";
import { join } from "node:path";
import { messages } from "./src/i18n/messages.js";
import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function metadata(html, copy) {
    return html.replaceAll("__HOME_TITLE__", copy.homeSeo)
        .replaceAll("__HOME_DESCRIPTION__", copy.homeDescription);
}

function homePages(standalone) {
    return {
        name: "home-pages",
        enforce: "post",
        transformIndexHtml(html, ctx) {
            return ctx.server ? metadata(html, messages.en) : html;
        },
        generateBundle(_, bundle) {
            const shell = bundle["index.html"].source;
            if (standalone) {
                bundle["index.html"].source = metadata(shell, messages.en)
                    .replace("</head>", '<meta name="robots" content="noindex" /></head>');
                return;
            }
            const marker = "<!-- home-content -->";
            if (!shell.includes(marker)) throw new Error("Missing home-content marker in index.html");
            bundle["index.html"].source = metadata(shell, messages.en);
            for (const [lang, copy] of Object.entries(messages)) {
                const source = metadata(shell, copy).replace('lang="en"', `lang="${lang}"`)
                    .replace(/<noscript>.*<\/noscript>/, "")
                    .replace(marker, `<main class="hero-bg flex min-h-dvh flex-col items-center justify-center bg-gray-900 px-4 text-center text-white">
                        <h1 class="text-3xl font-bold">${copy.homeTitle}</h1>
                        <p>${copy.appTagline}</p>
                        <details class="mt-5 max-w-xl"><summary>${copy.guestQuestion}</summary><p>${copy.guestAnswer}</p></details>
                        <noscript>${lang === "vi" ? "Bật JavaScript để tạo link." : "Enable JavaScript to create links."}</noscript>
                    </main>`);
                this.emitFile({ type: "asset", fileName: `home-${lang}.html`, source });
            }
        },
        writeBundle({ dir }) {
            if (standalone) {
                const preview = readFileSync(join(dir, "index.html"), "utf8");
                if (!preview.includes('name="robots" content="noindex"')) throw new Error("Preview must be noindex");
                return;
            }
            for (const [lang, copy] of Object.entries(messages)) {
                const html = readFileSync(join(dir, `home-${lang}.html`), "utf8");
                const required = [
                    `<html lang="${lang}"`, `<title>${copy.homeSeo}</title>`,
                    `name="description" content="${copy.homeDescription}"`,
                    `>${copy.homeTitle}</h1>`, copy.guestAnswer,
                ];
                if (html.includes("__HOME_") || required.some(text => !html.includes(text))) {
                    throw new Error(`Invalid homepage HTML for ${lang}`);
                }
            }
        },
    };
}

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
        plugins: [react(), homePages(mode === "standalone"), tailwindcss(), { name: "site-url", transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl) }],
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
