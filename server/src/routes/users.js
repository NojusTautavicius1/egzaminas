import { Router } from "express";
import { pool } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { checkId } from "../middleware/id.js";

const router = Router();
router.param("id", checkId);

router.get("/", async (req, res) => {
  const [users] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.is_blocked, COUNT(e.id) AS event_count
     FROM users u LEFT JOIN events e ON e.user_id = u.id
     GROUP BY u.id, u.name, u.email, u.role, u.is_blocked
     ORDER BY u.name`,
  );
  res.render("users", { users });
});

router.post("/:id/block", async (req, res) => {
  const blocked = req.body?.blocked;
  if (blocked !== "1" && blocked !== "0") {
    throw new HttpError(400, "Neleistina reikšmė");
  }
  // Kitaip administratorius galėtų netyčia užsirakinti ir sistema liktų be jo
  if (Number(req.params.id) === req.user.id) {
    throw new HttpError(400, "Negalite užblokuoti savęs");
  }

  const [result] = await pool.execute(
    "UPDATE users SET is_blocked = ? WHERE id = ?",
    [blocked === "1", req.params.id],
  );
  if (result.affectedRows === 0) {
    throw new HttpError(404, "Vartotojas nerastas");
  }

  req.session.flash =
    blocked === "1" ? "Vartotojas užblokuotas" : "Vartotojas atblokuotas";
  res.redirect("/admin/users");
});

export default router;
