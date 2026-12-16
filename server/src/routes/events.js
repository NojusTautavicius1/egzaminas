import { Router } from "express";
import { pool } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { checkId } from "../middleware/id.js";
import { deleteImage, readImage, saveImage } from "../middleware/upload.js";
import { readEventForm, validateEvent } from "../validators/event.js";

const router = Router();
router.param("id", checkId);

const EMPTY_FORM = { title: "", categoryId: "", startsAt: "", location: "" };
const STATUSES = ["pending", "approved", "blocked"];
const MODERATION_STATUSES = ["approved", "blocked"];

// <input type="datetime-local"> laukia vietinio laiko be sekundžių: 2026-12-20T18:00
function toInputDate(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

async function renderEventForm(
  res,
  { eventId, currentImage, values, errors = {}, status = 200 },
) {
  const [categories] = await pool.query(
    "SELECT id, name FROM categories ORDER BY name",
  );
  res.status(status).render("event-form", {
    eventId,
    currentImage,
    values,
    errors,
    categories,
    minStartsAt: toInputDate(new Date()),
  });
}

// Savininko patikra vienoje vietoje: ją naudoja redagavimas ir trynimas
async function findOwnEvent(req, { adminAllowed = false } = {}) {
  const [[event]] = await pool.execute(
    `SELECT id, title, category_id, starts_at, location, image_path, user_id
     FROM events WHERE id = ?`,
    [req.params.id],
  );
  if (!event) throw new HttpError(404, "Renginys nerastas");

  const isOwner = event.user_id === req.user.id;
  const isAdmin = adminAllowed && req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    throw new HttpError(403, "Galite keisti tik savo renginius");
  }
  return event;
}

router.get("/", async (req, res) => {
  const isAdmin = req.user.role === "admin";
  const statusFilter =
    isAdmin && STATUSES.includes(req.query.status) ? req.query.status : "";

  const conditions = [];
  const params = [];
  if (!isAdmin) {
    conditions.push("e.user_id = ?");
    params.push(req.user.id);
  }
  if (statusFilter) {
    conditions.push("e.status = ?");
    params.push(statusFilter);
  }
  const where =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [events] = await pool.execute(
    `SELECT e.id, e.title, c.name AS category, e.starts_at, e.location, e.image_path, e.status,
            e.user_id, u.name AS author
     FROM events e
     JOIN categories c ON c.id = e.category_id
     JOIN users u ON u.id = e.user_id
     ${where}
     ORDER BY e.starts_at`,
    params,
  );
  res.render("events", { events, statusFilter });
});

// Iš kalendoriaus ateina ?date=2026-12-21, tada laukas užpildomas ta diena 18:00
router.get("/new", (req, res) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date ?? "")
    ? req.query.date
    : "";
  const startsAt = date ? `${date}T18:00` : "";
  renderEventForm(res, { values: { ...EMPTY_FORM, startsAt } });
});

router.post("/new", readImage, async (req, res) => {
  const values = readEventForm(req.body);
  const errors = await validateEvent(values, req.file, {
    imageRequired: true,
    imageError: req.imageError,
  });
  if (Object.keys(errors).length > 0) {
    return renderEventForm(res, { values, errors, status: 400 });
  }

  const imagePath = await saveImage(req.file);
  await pool.execute(
    `INSERT INTO events (title, category_id, starts_at, location, image_path, user_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      values.title,
      values.categoryId,
      new Date(values.startsAt),
      values.location,
      imagePath,
      req.user.id,
    ],
  );
  req.session.flash =
    "Renginys sukurtas. Jis bus rodomas viešai, kai jį patvirtins administratorius";
  res.redirect("/admin/events");
});

router.get("/:id/edit", async (req, res) => {
  const event = await findOwnEvent(req);
  const values = {
    title: event.title,
    categoryId: String(event.category_id),
    startsAt: toInputDate(event.starts_at),
    location: event.location,
  };
  renderEventForm(res, {
    eventId: event.id,
    currentImage: event.image_path,
    values,
  });
});

router.post("/:id/edit", readImage, async (req, res) => {
  const event = await findOwnEvent(req);
  const values = readEventForm(req.body);
  const errors = await validateEvent(values, req.file, {
    imageRequired: false,
    imageError: req.imageError,
  });
  if (Object.keys(errors).length > 0) {
    return renderEventForm(res, {
      eventId: event.id,
      currentImage: event.image_path,
      values,
      errors,
      status: 400,
    });
  }

  const imagePath = req.file ? await saveImage(req.file) : event.image_path;
  // Pakeistas renginys vėl laukia patvirtinimo, kad po patvirtinimo nebūtų galima įrašyti netinkamo turinio
  await pool.execute(
    `UPDATE events
     SET title = ?, category_id = ?, starts_at = ?, location = ?, image_path = ?, status = 'pending'
     WHERE id = ?`,
    [
      values.title,
      values.categoryId,
      new Date(values.startsAt),
      values.location,
      imagePath,
      event.id,
    ],
  );
  if (req.file) await deleteImage(event.image_path);

  req.session.flash =
    "Pakeitimai išsaugoti. Renginys vėl laukia administratoriaus patvirtinimo";
  res.redirect("/admin/events");
});

router.post("/:id/delete", async (req, res) => {
  const event = await findOwnEvent(req, { adminAllowed: true });
  await pool.execute("DELETE FROM events WHERE id = ?", [event.id]);
  await deleteImage(event.image_path);

  req.session.flash = `Renginys „${event.title}“ ištrintas`;
  res.redirect("/admin/events");
});

router.post("/:id/status", requireAdmin, async (req, res) => {
  const status = req.body?.status;
  if (!MODERATION_STATUSES.includes(status)) {
    throw new HttpError(400, "Neleistina būsena");
  }

  const [result] = await pool.execute(
    "UPDATE events SET status = ? WHERE id = ?",
    [status, req.params.id],
  );
  if (result.affectedRows === 0) throw new HttpError(404, "Renginys nerastas");

  req.session.flash =
    status === "approved" ? "Renginys patvirtintas" : "Renginys užblokuotas";
  res.redirect("/admin/events");
});

export default router;
