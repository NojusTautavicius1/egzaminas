import { pool } from "../db.js";
import { detectImageExtension } from "../middleware/upload.js";

// Toks formatas ateina iš <input type="datetime-local">, pvz. 2026-12-20T18:00
const DATETIME_LOCAL_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// Iš formos paimami tik šie laukai, todėl status ar user_id per formą pakeisti negalima
export function readEventForm(body = {}) {
  return {
    title: String(body.title ?? "").trim(),
    categoryId: String(body.categoryId ?? ""),
    startsAt: String(body.startsAt ?? ""),
    location: String(body.location ?? "").trim(),
  };
}

async function categoryExists(categoryId) {
  if (!/^\d+$/.test(categoryId)) return false;
  const [rows] = await pool.execute("SELECT id FROM categories WHERE id = ?", [
    categoryId,
  ]);
  return rows.length > 0;
}

export async function validateEvent(
  values,
  file,
  { imageRequired, imageError },
) {
  const errors = {};

  if (values.title.length < 3 || values.title.length > 120) {
    errors.title = "Pavadinimas turi būti nuo 3 iki 120 simbolių";
  }
  if (!(await categoryExists(values.categoryId))) {
    errors.categoryId = "Pasirinkite kategoriją";
  }
  const startsAt = new Date(values.startsAt);
  if (
    !DATETIME_LOCAL_PATTERN.test(values.startsAt) ||
    Number.isNaN(startsAt.getTime())
  ) {
    errors.startsAt = "Įveskite renginio datą ir laiką";
  } else if (startsAt < new Date()) {
    errors.startsAt = "Renginio laikas negali būti praeityje";
  }
  if (values.location.length < 2 || values.location.length > 150) {
    errors.location = "Vieta turi būti nuo 2 iki 150 simbolių";
  }

  if (imageError) {
    errors.image = imageError;
  } else if (file && !detectImageExtension(file.buffer)) {
    errors.image = "Tinka tik JPG, PNG arba WEBP nuotraukos";
  } else if (!file && imageRequired) {
    errors.image = "Įkelkite renginio nuotrauką";
  }

  return errors;
}
