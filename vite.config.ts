import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** نسخهٔ sw.js را از محتوای خروجی می‌سازد تا گوشی‌ها هر انتشار تازه را بگیرند */
const swVersion = (): Plugin => {
  let out = "";
  return {
    name: "sw-version",
    apply: "build",
    configResolved: (c) => { out = path.resolve(c.root, c.build.outDir); },
    closeBundle: () => {
      const hash = createHash("sha256");
      const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).sort();
      for (const f of files) hash.update(fs.readFileSync(f));
      const sw = path.join(out, "sw.js");
      fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace("__BUILD__", hash.digest("hex").slice(0, 12)));
    },
  };
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), swVersion()],
  server: { host: true, allowedHosts: [".e2b.app"] },
  preview: { host: true, allowedHosts: [".e2b.app"] },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
