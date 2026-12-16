import { pool } from "../db.js";
import { HttpError } from "./errors.js";

// Vartotojas imamas iš DB kiekvienai užklausai, todėl užblokavimas ir rolės pakeitimas galioja iškart
export async function loadUser(req, res, next) {
  const { userId } = req.session;
  if (userId) {
    const [[user]] = await pool.execute(
      "SELECT id, name, role, is_blocked FROM users WHERE id = ?",
      [userId],
    );
    if (user && !user.is_blocked) req.user = user;
    else delete req.session.userId;
  }
  res.locals.user = req.user;
  next();
}

export function requireLogin(req, res, next) {
  if (!req.user) return res.redirect("/");
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    throw new HttpError(403, "Šį veiksmą gali atlikti tik administratorius");
  }
  next();
}
