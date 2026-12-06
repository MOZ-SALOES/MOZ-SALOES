import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://moz-saloes.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function positiveLimit(value: string | undefined, fallback: number, maximum: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= maximum ? parsed : fallback;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "authentication_required" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "";
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS") ?? "";
  const openAiKey = Deno.env.get("OPENAI_API_KEY") ?? "";
  const aiEnabled = Deno.env.get("MOZ_AI_IMAGE_ENABLED") === "true" && Boolean(openAiKey);
  const model = Deno.env.get("MOZ_IMAGE_MODEL") ?? "gpt-image-2";

  let publishableKey = "";
  let serviceKey = "";
  try {
    publishableKey = JSON.parse(publishableKeysRaw).default ?? "";
    serviceKey = JSON.parse(secretKeysRaw).default ?? "";
  } catch {
    return json(503, { error: "server_configuration_invalid" });
  }
  if (!supabaseUrl || !publishableKey || !serviceKey) {
    return json(503, { error: "server_configuration_missing" });
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return json(401, { error: "invalid_session" });
  const userId = userData.user.id;

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { error: "invalid_json" }); }
  if (body.action !== "status" && body.action !== "generate") return json(400, { error: "unsupported_action" });
  const { data: salon, error: salonError } = await userClient
    .from("salons").select("id").eq("owner_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (body.action === "status") return json(200, { enabled: Boolean(aiEnabled && salon && !salonError) });
  if (salonError || !salon) return json(403, { error: "active_salon_required" });
  if (!aiEnabled) return json(503, { error: "ai_generation_not_configured" });

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const userPrompt = cleanText(body.prompt, 600);
  if (userPrompt.length < 8) return json(400, { error: "prompt_too_short" });
  const usageDate = new Date().toISOString().slice(0, 10);
  const userLimit = positiveLimit(Deno.env.get("MOZ_AI_USER_DAILY_LIMIT"), 3, 20);
  const globalLimit = positiveLimit(Deno.env.get("MOZ_AI_GLOBAL_DAILY_LIMIT"), 50, 500);
  const { data: reserved, error: quotaError } = await admin.rpc("reserve_ai_image_generation", {
    p_user_id: userId,
    p_usage_date: usageDate,
    p_user_limit: userLimit,
    p_global_limit: globalLimit,
  });
  if (quotaError) return json(503, { error: "ai_quota_unavailable" });
  if (reserved !== true) return json(429, { error: "daily_generation_limit_reached" });

  const service = cleanText(body.service, 90);
  const place = cleanText(body.place, 70);
  const prompt = [
    "Create one original, photorealistic premium commercial photograph to be used as a background in a beauty salon advertising poster in Mozambique.",
    service ? "Beauty service: " + service + "." : "",
    place ? "Location context: " + place + "." : "",
    "Creative direction: " + (userPrompt || "elegant professional beauty salon photography") + ".",
    "Portrait 4:5 composition, realistic African hair textures and natural skin tones where people appear, professional studio lighting, tasteful editorial composition, clear visual subject and enough clean negative space for text to be added later.",
    "Do not include text, letters, typography, logos, brand marks, watermarks, QR codes, borders, poster layouts, screenshots or interface elements. Do not imitate a real identifiable person."
  ].filter(Boolean).join(" ");

  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Authorization": "Bearer " + openAiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        size: "1088x1360",
        quality: "high",
        output_format: "webp",
        output_compression: 80,
        background: "opaque",
        n: 1,
        user: userId,
      }),
      signal: AbortSignal.timeout(90000),
    });
    if (!response.ok) {
      await admin.rpc("release_ai_image_generation", { p_user_id: userId, p_usage_date: usageDate });
      console.error("Image provider failed", { status: response.status });
      return json(502, { error: "image_provider_failed" });
    }
    const result = await response.json();
    const imageBase64 = result?.data?.[0]?.b64_json;
    if (typeof imageBase64 !== "string" || imageBase64.length < 1000 || imageBase64.length > 24000000) {
      await admin.rpc("release_ai_image_generation", { p_user_id: userId, p_usage_date: usageDate });
      return json(502, { error: "invalid_image_provider_response" });
    }
    return json(200, { image_base64: imageBase64, mime_type: "image/webp", model });
  } catch (error) {
    await admin.rpc("release_ai_image_generation", { p_user_id: userId, p_usage_date: usageDate });
    console.error("Image generation request failed", { name: error instanceof Error ? error.name : "unknown" });
    return json(502, { error: "image_generation_unavailable" });
  }
});
