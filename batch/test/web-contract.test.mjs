import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createNotificationMessage,
  deadlineLabel,
  matchedValues,
  parseKeywords,
} from "../../web/lib/domain.mjs";

const html = await readFile(new URL("../../web/index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../../web/app.mjs", import.meta.url), "utf8");
const adminHtml = await readFile(new URL("../../web/admin-demo.html", import.meta.url), "utf8");
const adminApp = await readFile(new URL("../../web/admin-demo.mjs", import.meta.url), "utf8");
const manifest = JSON.parse(
  await readFile(new URL("../../web/manifest.webmanifest", import.meta.url), "utf8"),
);

const subsidy = {
  title: "小規模事業者向け販路開拓補助金",
  region: "東京都",
  prefecture: "東京都",
  city: "",
  target: "中小企業・個人事業主",
  summary: "販路開拓と広告費を支援します。",
  deadline: "2026-07-31",
  official_url: "https://example.com",
};

test("production web app exposes all required product areas", () => {
  for (const id of [
    "auth-form",
    "desktop-nav",
    "mobile-nav",
    "page-content",
    "condition-form",
    "detail-dialog",
  ]) {
    assert.ok(html.includes(`id="${id}"`), `missing web UI area: ${id}`);
  }
  for (const page of ["home", "subsidies", "conditions", "notifications", "settings"]) {
    assert.ok(app.includes(`${page}:`), `missing page renderer: ${page}`);
  }
});

test("web app is installable as a standalone PWA", () => {
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.lang, "ja");
  assert.ok(manifest.icons.length > 0);
  assert.match(html, /rel="manifest"/);
  assert.match(app, /serviceWorker\.register/);
});

test("remote mode clears demo login credentials", () => {
  assert.match(app, /if \(!demoMode\)/);
  assert.match(app, /#auth-email"\)\.value = ""/);
  assert.match(app, /#auth-password"\)\.value = ""/);
});

test("admin UI mock exposes operational review areas", () => {
  for (const area of ["補助金管理", "情報源・クロール", "ユーザー", "通知配信", "システム設定"]) {
    assert.ok(adminApp.includes(area), `missing admin area: ${area}`);
  }
  assert.match(adminHtml, /id="review-drawer"/);
  assert.match(adminApp, /data-review-action="publish"/);
  assert.match(adminApp, /UIモック/);
});

test("web condition parser removes blanks and duplicates", () => {
  assert.deepEqual(parseKeywords("販路開拓、 IT導入,販路開拓、"), ["販路開拓", "IT導入"]);
});

test("web matching and notification formatting align with the shared contract", () => {
  const matched = matchedValues({
    prefecture: "東京都",
    city: "",
    industry: "",
    keywords: ["販路開拓", "設備投資"],
    is_active: true,
  }, subsidy);
  assert.deepEqual(matched, ["東京都", "販路開拓"]);
  const message = createNotificationMessage(subsidy, matched);
  assert.match(message, /締切：2026\/07\/31/);
  assert.match(message, /一致条件：\n・東京都\n・販路開拓/);
});

test("deadline label highlights imminent deadlines", () => {
  assert.equal(deadlineLabel("2026-06-10", new Date("2026-06-06T09:00:00")), "締切まで4日");
});
