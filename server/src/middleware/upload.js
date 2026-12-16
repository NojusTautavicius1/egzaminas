import { randomUUID } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";

export const UPLOAD_DIR = path.resolve(import.meta.dirname, "../../uploads");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Failas laikomas atmintyje, kol patikrinami visi formos laukai.
// Todėl nepavykus išsaugoti renginio diske nelieka nereikalingų failų.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
}).single("image");

// Multer klaida (per didelis failas) parodoma formoje kartu su kitomis klaidomis
export function readImage(req, res, next) {
  upload(req, res, (err) => {
    if (!(err instanceof multer.MulterError)) return next(err);
    req.imageError =
      err.code === "LIMIT_FILE_SIZE"
        ? "Nuotrauka per didelė (iki 2 MB)"
        : "Nuotraukos įkelti nepavyko";
    next();
  });
}

// Naršyklės atsiųstą tipą ir pavadinimą galima suklastoti, todėl tikrinami pirmieji failo baitai
export function detectImageExtension(buffer) {
  if (buffer.subarray(0, 3).toString("hex") === "ffd8ff") return ".jpg";
  if (buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
    return ".png";
  }
  const isWebp =
    buffer.toString("latin1", 0, 4) === "RIFF" &&
    buffer.toString("latin1", 8, 12) === "WEBP";
  return isWebp ? ".webp" : null;
}

export async function saveImage(file) {
  const fileName = randomUUID() + detectImageExtension(file.buffer);
  await writeFile(path.join(UPLOAD_DIR, fileName), file.buffer);
  return fileName;
}

export async function deleteImage(fileName) {
  await rm(path.join(UPLOAD_DIR, path.basename(fileName)), { force: true });
}
