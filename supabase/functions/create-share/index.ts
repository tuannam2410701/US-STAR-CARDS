import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function decodeDataUrl(value: string) {
  const match = value.match(/^data:([^;,]+);base64,([\s\S]+)$/);
  if (!match) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const mime = match[1].toLowerCase();
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/mp4": "m4a", "audio/ogg": "ogg" } as Record<string,string>)[mime];
  if (!ext) throw new Error("Định dạng ảnh hoặc âm thanh chưa được hỗ trợ: " + mime);
  return { bytes, mime, ext };
}

async function moveMedia(value: unknown, key: string, folder: string, supabase: ReturnType<typeof createClient>): Promise<unknown> {
  if (typeof value === "string" && value.startsWith("data:")) {
    const file = decodeDataUrl(value);
    if (!file) return value;
    if (file.bytes.byteLength > 20_000_000) throw new Error("Một tệp media vượt quá giới hạn 20 MB.");
    const path = folder + "/" + crypto.randomUUID() + "." + file.ext;
    const { error } = await supabase.storage.from("shared-media").upload(path, file.bytes, { contentType: file.mime, upsert: false });
    if (error) throw error;
    return supabase.storage.from("shared-media").getPublicUrl(path).data.publicUrl;
  }
  if (Array.isArray(value)) return await Promise.all(value.map((item, i) => moveMedia(item, String(i), folder, supabase)));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      out[childKey] = await moveMedia(childValue, childKey, folder, supabase);
    }
    return out;
  }
  return value;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 35_000_000) return json({ error: "Bộ sưu tập quá lớn để chia sẻ trong một lần." }, 413);
    const body = JSON.parse(raw);
    const payload = body?.payload;
    if (!payload || payload.app !== "Starry Hollywood Cards" || !payload.managerData || !payload.state) {
      return json({ error: "Dữ liệu bộ sưu tập không hợp lệ." }, 400);
    }
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
    const id = crypto.randomUUID();
    const portablePayload = await moveMedia(payload, "root", id, supabase);
    const { error } = await supabase.from("shared_collections").insert({ id, payload: portablePayload });
    if (error) throw error;
    return json({ id });
  } catch (error) {
    console.error("create-share:", error);
    return json({ error: error instanceof Error ? error.message : "Không thể tạo link chia sẻ." }, 400);
  }
});
