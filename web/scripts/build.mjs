import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const dist = join(root, "dist");
const supabaseUrl = String(process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const anonKey = String(process.env.SUPABASE_ANON_KEY ?? "");
const remote = Boolean(supabaseUrl && anonKey);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const entry of [
  "index.html",
  "styles.css",
  "app.mjs",
  "admin-demo.html",
  "admin-demo.css",
  "admin-demo.mjs",
  "manifest.webmanifest",
  "sw.js",
  "vercel.json",
  "assets",
  "lib",
]) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}

const config = `window.SUBSIDY_APP_CONFIG = ${JSON.stringify({
  mode: remote ? "remote" : "demo",
  apiBaseUrl: remote ? `${supabaseUrl}/functions/v1/api` : "",
  anonKey: remote ? anonKey : "",
  appName: "補助金情報",
}, null, 2)};\n`;

await writeFile(join(dist, "config.js"), config, "utf8");

const serviceWorkerPath = join(dist, "sw.js");
const serviceWorker = await readFile(serviceWorkerPath, "utf8");
await writeFile(
  serviceWorkerPath,
  serviceWorker.replace(
    /const CACHE_NAME = "[^"]+";/,
    `const CACHE_NAME = "subsidy-info-web-${Date.now()}";`,
  ),
  "utf8",
);

console.log(`Web build complete: ${remote ? "Supabase" : "demo"} mode`);
