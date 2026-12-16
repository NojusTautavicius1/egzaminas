import { Router } from "express";
import { pool } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { checkId } from "../middleware/id.js";

const router = Router();
router.param("id", checkId);

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Viešai rodomas tik patvirtintas, dar neįvykęs renginys, kurio autorius neužblokuotas
const PUBLIC_EVENT =
  "e.status = 'approved' AND u.is_blocked = FALSE AND e.starts_at >= NOW()";

function readDate(value, field) {
  if (!value) return null;
  const [year, month, day] = String(value).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  // 2026-02-31 JavaScript paverstų kovo 3 d., todėl tikrinama, ar diena ir mėnuo nepasikeitė
  if (
    !DATE_PATTERN.test(value) ||
    date.getDate() !== day ||
    date.getMonth() !== month - 1
  ) {
    throw new HttpError(400, "Neteisinga data", {
      [field]: "Data turi būti formato MMMM-MM-DD",
    });
  }
  return date;
}

function readFilters(query) {
  const { categoryId } = query;
  if (categoryId && !/^[1-9]\d*$/.test(categoryId)) {
    throw new HttpError(400, "Neteisinga kategorija", {
      categoryId: "Kategorija turi būti skaičius",
    });
  }
  const from = readDate(query.from, "from");
  const to = readDate(query.to, "to");
  if (from && to && from > to) {
    throw new HttpError(400, "Neteisingas laikotarpis", {
      to: "Data „iki“ negali būti ankstesnė nei „nuo“",
    });
  }
  return { categoryId: categoryId || null, from, to };
}

function toPublicEvent(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    startsAt: row.starts_at,
    location: row.location,
    imageUrl: `/uploads/${row.image_path}`,
    rating: row.rating,
  };
}

router.get("/categories", async (req, res) => {
  const [categories] = await pool.query(
    "SELECT id, name FROM categories ORDER BY name",
  );
  res.json(categories);
});

router.get("/events", async (req, res) => {
  const { categoryId, from, to } = readFilters(req.query);

  const conditions = [PUBLIC_EVENT];
  const params = [];
  if (categoryId) {
    conditions.push("e.category_id = ?");
    params.push(categoryId);
  }
  if (from) {
    conditions.push("e.starts_at >= ?");
    params.push(from);
  }
  if (to) {
    // Įtraukiama visa paskutinė diena: iki kitos dienos vidurnakčio
    const dayAfter = new Date(to);
    dayAfter.setDate(dayAfter.getDate() + 1);
    conditions.push("e.starts_at < ?");
    params.push(dayAfter);
  }

  const [rows] = await pool.execute(
    `SELECT e.id, e.title, c.name AS category, e.starts_at, e.location, e.image_path,
            COUNT(r.id) AS rating
     FROM events e
     JOIN categories c ON c.id = e.category_id
     JOIN users u ON u.id = e.user_id
     LEFT JOIN ratings r ON r.event_id = e.id
     WHERE ${conditions.join(" AND ")}
     GROUP BY e.id, e.title, c.name, e.starts_at, e.location, e.image_path
     ORDER BY e.starts_at, e.id`,
    params,
  );
  res.json(rows.map(toPublicEvent));
});

router.post("/events/:id/rate", async (req, res) => {
  const [[event]] = await pool.execute(
    `SELECT e.id FROM events e JOIN users u ON u.id = e.user_id
     WHERE e.id = ? AND ${PUBLIC_EVENT}`,
    [req.params.id],
  );
  if (!event) throw new HttpError(404, "Renginys nerastas");

  await pool.execute("INSERT INTO ratings (event_id) VALUES (?)", [event.id]);
  const [[{ rating }]] = await pool.execute(
    "SELECT COUNT(*) AS rating FROM ratings WHERE event_id = ?",
    [event.id],
  );
  res.status(201).json({ id: event.id, rating });
});

export default router;
