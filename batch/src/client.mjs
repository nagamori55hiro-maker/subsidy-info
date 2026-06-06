const required = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "BATCH_SECRET"];

export async function runBatch(path) {
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`環境変数が不足しています: ${missing.join(", ")}`);
  }

  const response = await fetch(
    `${process.env.SUPABASE_URL}/functions/v1/api${path}`,
    {
      method: "POST",
      headers: {
        apikey: process.env.SUPABASE_ANON_KEY,
        "x-batch-secret": process.env.BATCH_SECRET,
        "Content-Type": "application/json",
      },
    },
  );
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error ?? `HTTP ${response.status}`);
  }
  return result;
}
