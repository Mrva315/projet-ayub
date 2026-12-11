import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { UPLOAD_DIR } from "@/lib/db";
import { MEDIA_CONTENT_TYPES } from "@/lib/uploads";

// Sert les photos et vidéos envoyées (annonces, états des lieux, litiges).
// Les vidéos sont servies par morceaux (en-tête Range), indispensable pour Safari / iPhone.
export async function GET(req: Request, ctx: RouteContext<"/api/photos/[name]">) {
  const { name } = await ctx.params;
  if (!/^[a-f0-9]{24}\.(jpg|png|webp|mp4|mov|webm)$/.test(name)) {
    return new Response("Introuvable", { status: 404 });
  }
  const file = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return new Response("Introuvable", { status: 404 });
  const type = MEDIA_CONTENT_TYPES[name.split(".").pop()!];
  const size = fs.statSync(file).size;
  const headers = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  const range = req.headers.get("range");
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : size - Number(m[2]);
    let end = m[1] && m[2] ? Number(m[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  const stream = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new Response(stream, { headers: { ...headers, "Content-Length": String(size) } });
}
