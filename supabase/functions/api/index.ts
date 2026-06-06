import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const batchSecret = Deno.env.get("BATCH_SECRET") ?? "";
const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function corsHeaders(request: Request) {
  const origin = request.headers.get("Origin") ?? "";
  const allowedOrigin = allowedOrigins.includes("*")
    ? "*"
    : allowedOrigins.includes(origin) ? origin : allowedOrigins[0] ?? "";
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-batch-secret",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Vary": "Origin",
  };
}

const json = (request: Request, value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: corsHeaders(request) });

const bodyOf = async (request: Request) => {
  try {
    return await request.json();
  } catch {
    return {};
  }
};

type SessionPayload = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
};

const authPayload = (user: unknown, session: SessionPayload | null) => ({
  user,
  access_token: session?.access_token ?? null,
  refresh_token: session?.refresh_token ?? null,
  expires_at: session?.expires_at ?? null,
});

const conditionPayload = (body: Record<string, unknown>) => ({
  prefecture: String(body.prefecture ?? "").trim(),
  city: String(body.city ?? "").trim(),
  industry: String(body.industry ?? "").trim(),
  keywords: Array.isArray(body.keywords)
    ? body.keywords.map((value) => String(value).trim()).filter(Boolean).slice(0, 20)
    : [],
  is_active: body.is_active !== false,
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(request) });
  }

  try {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^.*\/api/, "") || "/";
    const authHeader = request.headers.get("Authorization") ?? "";
    const client = createClient(supabaseUrl, anonKey, {
      global: { headers: authHeader ? { Authorization: authHeader } : {} },
      auth: { persistSession: false },
    });
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    if (request.method === "POST" && path === "/auth/signup") {
      const body = await bodyOf(request);
      const { data, error } = await client.auth.signUp({
        email: String(body.email ?? "").trim(),
        password: String(body.password ?? ""),
        options: { data: { name: String(body.name ?? "").trim() } },
      });
      if (error) return json(request, { error: error.message }, 400);
      if (!data.user) return json(request, { error: "ユーザーを作成できませんでした。" }, 400);
      const profile = {
        id: data.user.id,
        email: data.user.email ?? body.email,
        name: String(body.name ?? "").trim(),
        plan: "free",
        notification_enabled: true,
        created_at: data.user.created_at,
      };
      return json(request, authPayload(profile, data.session), 201);
    }

    if (request.method === "POST" && path === "/auth/login") {
      const body = await bodyOf(request);
      const { data, error } = await client.auth.signInWithPassword({
        email: String(body.email ?? "").trim(),
        password: String(body.password ?? ""),
      });
      if (error) return json(request, { error: "メールアドレスまたはパスワードが正しくありません。" }, 401);
      const { data: profile, error: profileError } = await client
        .from("users")
        .select("*")
        .eq("id", data.user.id)
        .single();
      if (profileError) return json(request, { error: profileError.message }, 400);
      return json(request, authPayload(profile, data.session));
    }

    if (request.method === "POST" && path === "/auth/refresh") {
      const body = await bodyOf(request);
      const refreshToken = String(body.refresh_token ?? "");
      if (!refreshToken) return json(request, { error: "再ログインが必要です。" }, 401);
      const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
      if (error || !data.session || !data.user) {
        return json(request, { error: "セッションの有効期限が切れました。再ログインしてください。" }, 401);
      }
      const { data: profile, error: profileError } = await admin
        .from("users")
        .select("*")
        .eq("id", data.user.id)
        .single();
      if (profileError) return json(request, { error: profileError.message }, 400);
      return json(request, authPayload(profile, data.session));
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    const user = userData.user;

    if (request.method === "POST" && path === "/auth/logout") {
      if (!user || userError) return json(request, { error: "認証が必要です。" }, 401);
      const logoutResponse = await fetch(`${supabaseUrl}/auth/v1/logout`, {
        method: "POST",
        headers: { apikey: anonKey, Authorization: authHeader },
      });
      if (!logoutResponse.ok) return json(request, { error: "ログアウトに失敗しました。" }, 400);
      return json(request, {});
    }

    if (request.method === "POST" && path === "/batch/crawl-subsidies") {
      if (request.headers.get("x-batch-secret") !== batchSecret || !batchSecret) {
        return json(request, { error: "バッチ認証に失敗しました。" }, 401);
      }
      const { data: sources, error: sourceError } = await admin
        .from("subsidy_sources")
        .select("id, source_type")
        .eq("is_active", true);
      if (sourceError) return json(request, { error: sourceError.message }, 400);
      const seedSource = sources?.find((source) => source.source_type === "seed");
      if (!seedSource) return json(request, { inserted: 0 });

      const seed = {
        source_id: seedSource.id,
        title: "小規模事業者向け販路開拓補助金",
        region: "東京都",
        prefecture: "東京都",
        city: "",
        target: "中小企業・個人事業主",
        summary: "東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。",
        deadline: "2026-07-31",
        official_url: "https://example.com",
        content_hash: await sha256("小規模事業者向け販路開拓補助金|2026-07-31|https://example.com"),
      };
      const { data, error } = await admin
        .from("subsidies")
        .upsert(seed, { onConflict: "content_hash", ignoreDuplicates: true })
        .select("id");
      if (error) return json(request, { error: error.message }, 400);
      return json(request, { inserted: data?.length ?? 0 });
    }

    if (
      request.method === "POST" &&
      path === "/batch/match-user-conditions" &&
      request.headers.get("x-batch-secret") === batchSecret &&
      batchSecret
    ) {
      const { data, error } = await admin.rpc("match_user_conditions", { p_user_id: null });
      return error
        ? json(request, { error: error.message }, 400)
        : json(request, { notifications_created: data ?? 0 });
    }

    if (!user || userError) return json(request, { error: "認証が必要です。" }, 401);

    if (request.method === "GET" && path === "/me") {
      const { data, error } = await client.from("users").select("*").eq("id", user.id).single();
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }

    if (request.method === "PUT" && path === "/me") {
      const body = await bodyOf(request);
      const updates: Record<string, unknown> = {};
      if (typeof body.name === "string") updates.name = body.name.trim().slice(0, 100);
      if (typeof body.notification_enabled === "boolean") {
        updates.notification_enabled = body.notification_enabled;
      }
      const { data, error } = await client
        .from("users")
        .update(updates)
        .eq("id", user.id)
        .select()
        .single();
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }

    if (request.method === "GET" && path === "/conditions") {
      const { data, error } = await client
        .from("user_conditions")
        .select("*")
        .order("created_at", { ascending: false });
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }

    if (request.method === "POST" && path === "/conditions") {
      const body = await bodyOf(request);
      const { data, error } = await client
        .from("user_conditions")
        .insert({ ...conditionPayload(body), user_id: user.id })
        .select()
        .single();
      return error ? json(request, { error: error.message }, 400) : json(request, data, 201);
    }

    const conditionMatch = path.match(/^\/conditions\/([0-9a-f-]+)$/i);
    if (conditionMatch && request.method === "PUT") {
      const body = await bodyOf(request);
      const { data, error } = await client
        .from("user_conditions")
        .update(conditionPayload(body))
        .eq("id", conditionMatch[1])
        .select()
        .single();
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }
    if (conditionMatch && request.method === "DELETE") {
      const { error } = await client.from("user_conditions").delete().eq("id", conditionMatch[1]);
      return error ? json(request, { error: error.message }, 400) : json(request, {});
    }

    if (request.method === "GET" && path === "/subsidies") {
      const q = (url.searchParams.get("q") ?? "").trim();
      const prefecture = (url.searchParams.get("prefecture") ?? "").trim();
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100), 1), 200);
      const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
      let query = client
        .from("subsidies")
        .select("*")
        .order("detected_at", { ascending: false })
        .range(offset, offset + limit - 1);
      if (q) {
        const safeQ = q.replaceAll(",", " ");
        query = query.or(`title.ilike.%${safeQ}%,target.ilike.%${safeQ}%,summary.ilike.%${safeQ}%`);
      }
      if (prefecture) query = query.eq("prefecture", prefecture);
      const { data, error } = await query;
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }

    const subsidyMatch = path.match(/^\/subsidies\/([0-9a-f-]+)$/i);
    if (subsidyMatch && request.method === "GET") {
      const { data, error } = await client
        .from("subsidies")
        .select("*")
        .eq("id", subsidyMatch[1])
        .single();
      return error ? json(request, { error: error.message }, 404) : json(request, data);
    }

    if (request.method === "GET" && path === "/notifications") {
      const { data, error } = await client
        .from("notifications")
        .select("*, subsidy:subsidies(*)")
        .order("created_at", { ascending: false });
      return error ? json(request, { error: error.message }, 400) : json(request, data);
    }

    const readMatch = path.match(/^\/notifications\/([0-9a-f-]+)\/read$/i);
    if (readMatch && request.method === "PUT") {
      const { error } = await client
        .from("notifications")
        .update({ is_read: true })
        .eq("id", readMatch[1]);
      return error ? json(request, { error: error.message }, 400) : json(request, {});
    }

    if (request.method === "POST" && path === "/batch/match-user-conditions") {
      const { data, error } = await admin.rpc("match_user_conditions", { p_user_id: user.id });
      return error
        ? json(request, { error: error.message }, 400)
        : json(request, { notifications_created: data ?? 0 });
    }

    return json(request, { error: "ルートが見つかりません。" }, 404);
  } catch (error) {
    return json(
      request,
      { error: error instanceof Error ? error.message : "予期しないエラーが発生しました。" },
      500,
    );
  }
});

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
