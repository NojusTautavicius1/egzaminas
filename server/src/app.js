import path from "node:path";
import express from "express";
import session from "express-session";
import { loadUser, requireAdmin, requireLogin } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { UPLOAD_DIR } from "./middleware/upload.js";
import apiRouter from "./routes/api.js";
import authRouter from "./routes/auth.js";
import calendarRouter from "./routes/calendar.js";
import categoriesRouter from "./routes/categories.js";
import eventsRouter from "./routes/events.js";
import usersRouter from "./routes/users.js";

const SESSION_MS = 8 * 60 * 60 * 1000;
const serverDir = path.resolve(import.meta.dirname, "..");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(import.meta.dirname, "views"));
app.locals.formatDate = (date) =>
  date.toLocaleString("lt-LT", { dateStyle: "medium", timeStyle: "short" });
app.locals.formatTime = (date) =>
  date.toLocaleString("lt-LT", { hour: "2-digit", minute: "2-digit" });
// Būsenų pavadinimai vienoje vietoje: juos naudoja sąrašas, kalendorius ir legenda
app.locals.STATUSES = {
  approved: "Patvirtintas",
  pending: "Laukia patvirtinimo",
  blocked: "Užblokuotas",
};

app.use(express.urlencoded());
app.use(express.json());
app.use(express.static(path.join(serverDir, "public")));
app.use(
  "/bootstrap",
  express.static(path.join(serverDir, "node_modules/bootstrap/dist")),
);
app.use("/uploads", express.static(UPLOAD_DIR));

// Viešam API sesija nereikalinga, todėl jis prijungiamas prieš ją
app.use("/api", apiRouter);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // sameSite: "lax" neleidžia svetimai svetainei atsiųsti formos su mūsų slapuku
    cookie: { httpOnly: true, sameSite: "lax", maxAge: SESSION_MS },
  }),
);
app.use(loadUser);
// Vienkartinis pranešimas, parodomas po nukreipimo (pvz. „Renginys sukurtas“)
app.use((req, res, next) => {
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  next();
});

app.use(authRouter);
app.use("/admin", requireLogin);
app.use("/admin/events", eventsRouter);
app.use("/admin/calendar", calendarRouter);
app.use("/admin/categories", requireAdmin, categoriesRouter);
app.use("/admin/users", requireAdmin, usersRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
