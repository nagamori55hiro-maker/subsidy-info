import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const apiSource = await readFile(
  new URL("../../supabase/functions/api/index.ts", import.meta.url),
  "utf8",
);
const schema = await readFile(
  new URL("../../supabase/migrations/202606060001_initial_schema.sql", import.meta.url),
  "utf8",
);

test("all requested API routes are present", () => {
  const routes = [
    "/auth/signup",
    "/auth/login",
    "/auth/refresh",
    "/auth/logout",
    "/conditions",
    "/subsidies",
    "/notifications",
    "/batch/crawl-subsidies",
    "/batch/match-user-conditions",
  ];
  for (const route of routes) {
    assert.ok(apiSource.includes(route), `missing API route: ${route}`);
  }
  assert.match(apiSource, /conditions\\\/\(\[0-9a-f-\]\+\)/);
  assert.match(apiSource, /subsidies\\\/\(\[0-9a-f-\]\+\)/);
  assert.match(apiSource, /notifications\\\/\(\[0-9a-f-\]\+\)\\\/read/);
  assert.match(apiSource, /request\.method === "PUT" && path === "\/me"/);
});

test("all requested database tables and duplicate guards are present", () => {
  for (const table of [
    "users",
    "user_conditions",
    "subsidy_sources",
    "subsidies",
    "notifications",
  ]) {
    assert.match(schema, new RegExp(`create table public\\.${table}`));
  }
  assert.match(schema, /content_hash text not null unique/);
  assert.match(schema, /unique \(user_id, subsidy_id\)/);
  assert.match(schema, /notification_enabled boolean not null default true/);
  assert.match(schema, /create_notification_message/);
  assert.match(schema, /match_user_conditions/);
});

test("row level security is enabled for user-owned data", () => {
  assert.match(schema, /alter table public\.users enable row level security/);
  assert.match(schema, /alter table public\.user_conditions enable row level security/);
  assert.match(schema, /alter table public\.notifications enable row level security/);
  assert.match(schema, /auth\.uid\(\) = user_id/);
});
