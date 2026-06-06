import { runBatch } from "./client.mjs";

try {
  const result = await runBatch("/batch/match-user-conditions");
  console.log(`作成通知: ${result.notifications_created}件`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
