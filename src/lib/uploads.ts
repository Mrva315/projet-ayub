import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { UPLOAD_DIR } from "./db";

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/** Types servis par /api/photos/[nom] */
export const MEDIA_CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
};

const files = (formData: FormData, field: string) =>
  formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);

/** Récupère les images d'un champ de formulaire, ou un message d'erreur. */
export function readImages(formData: FormData, field: string, max: number): File[] | string {
  const list = files(formData, field);
  if (list.length > max) return `${max} photos maximum.`;
  for (const f of list) {
    if (!IMAGE_TYPES[f.type]) return "Les photos doivent être en JPG, PNG ou WebP.";
    if (f.size > MAX_IMAGE_BYTES) return "Chaque photo doit faire moins de 10 Mo.";
  }
  return list;
}

/** Photos et vidéos mélangées (état des lieux). */
export function readMedia(formData: FormData, field: string, max: number): File[] | string {
  const list = files(formData, field);
  if (list.length > max) return `${max} fichiers maximum.`;
  for (const f of list) {
    if (IMAGE_TYPES[f.type]) {
      if (f.size > MAX_IMAGE_BYTES) return `La photo « ${f.name} » dépasse 10 Mo.`;
    } else if (VIDEO_TYPES[f.type]) {
      if (f.size > MAX_VIDEO_BYTES) return `La vidéo « ${f.name} » dépasse 100 Mo. Filmez des séquences plus courtes.`;
    } else {
      return `« ${f.name} » n'est pas accepté : photos JPG/PNG/WebP ou vidéos MP4/MOV/WebM.`;
    }
  }
  return list;
}

export function isVideo(file: File) {
  return !!VIDEO_TYPES[file.type];
}

/** Enregistre une photo ou une vidéo dans uploads/ et renvoie son nom de fichier. */
export async function saveImage(file: File): Promise<string> {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const ext = IMAGE_TYPES[file.type] ?? VIDEO_TYPES[file.type];
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}
