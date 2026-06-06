import { runBatch } from "./client.mjs";

try {
  const result = await runBatch("/batch/crawl-subsidies");
  console.log(`新規補助金: ${result.inserted}件`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
