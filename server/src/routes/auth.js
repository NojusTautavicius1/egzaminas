import bcrypt from "bcrypt";
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

const BCRYPT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_FAILED_LOGINS = 5;
const LOCK_MS = 15 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// El. paštas → { count, lockedUntil }. Laikoma atmintyje, todėl perkrovus serverį išsivalo
const failedLogins = new Map();

function normalizeEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function isFilledText(value) {
  return typeof value === "string" && value !== "";
}

function isLocked(email) {
  return failedLogins.get(email)?.lockedUntil > Date.now();
}

function registerFailedLogin(email) {
  const count = (failedLogins.get(email)?.count ?? 0) + 1;
  if (count < MAX_FAILED_LOGINS) {
    failedLogins.set(email, { count, lockedUntil: 0 });
  } else {
    failedLogins.set(email, { count: 0, lockedUntil: Date.now() + LOCK_MS });
  }
}

function validateRegistration({ name, email }, password, passwordRepeat) {
  const errors = {};
  if (name.length < 2 || name.length > 100) {
    errors.name = "Vardas turi būti nuo 2 iki 100 simbolių";
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    errors.email = "Įveskite teisingą el. paštą";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Slaptažodis turi būti bent ${MIN_PASSWORD_LENGTH} simbolių`;
  } else if (password !== passwordRepeat) {
    errors.passwordRepeat = "Slaptažodžiai nesutampa";
  }
  return errors;
}

router.get("/", (req, res) => {
  if (req.user) return res.redirect("/admin/events");
  res.render("login", { email: "", error: null });
});

router.post("/login", async (req, res) => {
  const { email: rawEmail, password } = req.body ?? {};
  // Objektas vietoj teksto ({"$gt": ""}) ar tušti laukai yra blogi duomenys, ne bandymas prisijungti
  if (!isFilledText(rawEmail) || !isFilledText(password)) {
    const error = "Įveskite el. paštą ir slaptažodį";
    return res.status(400).render("login", { email: "", error });
  }
  const email = normalizeEmail(rawEmail);

  if (isLocked(email)) {
    const error = "Per daug nesėkmingų bandymų. Pabandykite po 15 minučių";
    return res.status(429).render("login", { email, error });
  }

  const [[user]] = await pool.execute(
    "SELECT id, password_hash, is_blocked FROM users WHERE email = ?",
    [email],
  );
  // Vienodas atsakymas neatskleidžia, ar toks el. paštas registruotas
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    registerFailedLogin(email);
    const error = "Neteisingas el. paštas arba slaptažodis";
    return res.status(401).render("login", { email, error });
  }
  if (user.is_blocked) {
    const error = "Jūsų paskyra užblokuota. Kreipkitės į administratorių";
    return res.status(403).render("login", { email, error });
  }

  failedLogins.delete(email);
  req.session.userId = user.id;
  res.redirect("/admin/events");
});

router.get("/register", (req, res) => {
  if (req.user) return res.redirect("/admin/events");
  res.render("register", { values: { name: "", email: "" }, errors: {} });
});

router.post("/register", async (req, res) => {
  const values = {
    name: String(req.body?.name ?? "").trim(),
    email: normalizeEmail(req.body?.email),
  };
  const password = String(req.body?.password ?? "");
  const errors = validateRegistration(
    values,
    password,
    String(req.body?.passwordRepeat ?? ""),
  );
  if (Object.keys(errors).length > 0) {
    return res.status(400).render("register", { values, errors });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const [result] = await pool.execute(
      "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
      [values.email, values.name, passwordHash],
    );
    req.session.userId = result.insertId;
  } catch (err) {
    if (err.code !== "ER_DUP_ENTRY") throw err;
    const errors = { email: "Toks el. paštas jau užregistruotas" };
    return res.status(409).render("register", { values, errors });
  }
  res.redirect("/admin/events");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.redirect("/");
  });
});

export default router;
