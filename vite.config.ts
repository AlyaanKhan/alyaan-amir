import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Link previews need a full image address. Vercel supplies the domain; elsewhere set SITE_URL=https://your-domain
const env = (globalThis as any).process.env;
const site = (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) || "").replace(/\/$/, "");

export default defineConfig({
  plugins: [react(), { name: "share-image", transformIndexHtml: (html) => html.replace('content="/share.png"', `content="${site}/share.png"`) }],
});
