import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { UPLOAD_DIR } from "./db";

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 5 * 1024 * 1024;

/** Récupère les images d'un champ de formulaire, ou un message d'erreur. */
export function readImages(formData: FormData, field: string, max: number): File[] | string {
  const files = formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > max) return `${max} photos maximum.`;
  for (const f of files) {
    if (!IMAGE_TYPES[f.type]) return "Les photos doivent être en JPG, PNG ou WebP.";
    if (f.size > MAX_BYTES) return "Chaque photo doit faire moins de 5 Mo.";
  }
  return files;
}

/** Enregistre une image dans uploads/ et renvoie son nom de fichier. */
export async function saveImage(file: File): Promise<string> {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${randomBytes(12).toString("hex")}.${IMAGE_TYPES[file.type]}`;
  fs.writeFileSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}
