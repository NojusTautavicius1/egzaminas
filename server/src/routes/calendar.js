import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAYS_SHOWN = 42; // 6 savaitės, kad tilptų bet kuris mėnuo

// Vietinė data be laiko, pvz. 2026-12-21: pagal ją renginiai sudedami į dienas
function toDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function toMonthParam(date) {
  return toDayKey(date).slice(0, 7);
}

router.get("/", async (req, res) => {
  const month = MONTH_PATTERN.test(req.query.month ?? "")
    ? req.query.month
    : toMonthParam(new Date());
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1);

  // Kalendorius prasideda pirmadieniu: getDay() sekmadienį grąžina 0
  const start = new Date(firstDay);
  start.setDate(1 - ((firstDay.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + DAYS_SHOWN);

  const isAdmin = req.user.role === "admin";
  const [events] = await pool.execute(
    `SELECT id, title, starts_at, status, user_id, image_path
     FROM events
     WHERE starts_at >= ? AND starts_at < ? ${isAdmin ? "" : "AND user_id = ?"}
     ORDER BY starts_at`,
    isAdmin ? [start, end] : [start, end, req.user.id],
  );

  const now = new Date();
  const todayKey = toDayKey(now);
  const days = [];
  for (let i = 0; i < DAYS_SHOWN; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = toDayKey(date);
    const dayEvents = events.filter((event) => toDayKey(event.starts_at) === key);
    // Fone rodoma renginio, kurio laikas arčiausiai dabarties, nuotrauka
    const coverEvent = dayEvents.reduce(
      (closest, event) =>
        !closest ||
        Math.abs(event.starts_at - now) < Math.abs(closest.starts_at - now)
          ? event
          : closest,
      null,
    );
    days.push({
      key,
      number: date.getDate(),
      weekday: date.toLocaleString("lt-LT", { weekday: "long" }),
      isCurrentMonth: date.getMonth() === firstDay.getMonth(),
      isToday: key === todayKey,
      isPast: key < todayKey,
      events: dayEvents,
      coverImage: coverEvent?.image_path,
    });
  }

  res.render("calendar", {
    title: firstDay.toLocaleString("lt-LT", { month: "long", year: "numeric" }),
    days,
    prevMonth: toMonthParam(new Date(year, monthNumber - 2, 1)),
    nextMonth: toMonthParam(new Date(year, monthNumber, 1)),
  });
});

export default router;
