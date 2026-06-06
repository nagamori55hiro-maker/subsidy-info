import test from "node:test";
import assert from "node:assert/strict";
import {
  contentHash,
  createNotificationMessage,
  matchCondition,
} from "../src/domain.mjs";

const subsidy = {
  title: "小規模事業者向け販路開拓補助金",
  region: "東京都",
  prefecture: "東京都",
  city: "",
  target: "中小企業・個人事業主",
  deadline: "2026-07-31",
  summary:
    "東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。",
  officialUrl: "https://example.com",
};

test("content hash is stable and sensitive to identifying fields", () => {
  const first = contentHash(subsidy);
  const second = contentHash(subsidy);
  assert.equal(first, second);
  assert.equal(first.length, 64);
  assert.notEqual(first, contentHash({ ...subsidy, deadline: "2026-08-01" }));
});

test("condition matching returns the actual matched values", () => {
  const matched = matchCondition(
    {
      prefecture: "東京都",
      city: "",
      industry: "",
      keywords: ["販路開拓", "IT導入"],
    },
    subsidy,
  );
  assert.deepEqual(matched, ["東京都", "販路開拓"]);
});

test("a specified non-matching dimension rejects the subsidy", () => {
  const matched = matchCondition(
    {
      prefecture: "大阪府",
      city: "",
      industry: "",
      keywords: ["販路開拓"],
    },
    subsidy,
  );
  assert.deepEqual(matched, []);
});

test("notification message follows the requested Japanese template", () => {
  const message = createNotificationMessage(subsidy, ["東京都", "販路開拓"]);
  assert.match(message, /^【補助金情報】/);
  assert.match(message, /名称：小規模事業者向け販路開拓補助金/);
  assert.match(message, /締切：2026\/07\/31/);
  assert.match(message, /一致条件：\n・東京都\n・販路開拓/);
  assert.match(message, /URL：\nhttps:\/\/example\.com$/);
});
