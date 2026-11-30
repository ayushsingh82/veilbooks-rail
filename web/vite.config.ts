import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The public testnet sends no CORS headers, so the page reads /chain/* on its own origin.
// Dev: this proxy. Production: the rewrite in vercel.json.
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [".."] }, proxy: { "/chain": { target: "https://api-testnet.qore.host", changeOrigin: true, rewrite: (p) => p.replace(/^\/chain/, "") } } },
  // ../rollup/src is shared with this page but has no node_modules on a fresh install (Vercel only installs web/), so point rdk at this folder's copy.
  resolve: { dedupe: ["@qorechain/rdk"], alias: { "@qorechain/rdk": fileURLToPath(new URL("./node_modules/@qorechain/rdk", import.meta.url)) } },
});
