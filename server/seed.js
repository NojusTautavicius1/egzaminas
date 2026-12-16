// Ištrina visus duomenis ir įkelia pradinius: 2 paskyras, 4 kategorijas, 6 renginius su nuotraukomis.
import bcrypt from "bcrypt";
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pool } from "./src/db.js";
import { deleteImage, UPLOAD_DIR } from "./src/middleware/upload.js";

const SEED_IMAGES_DIR = path.join(import.meta.dirname, "seed-images");
const BCRYPT_ROUNDS = 10;

const { ADMIN_PASSWORD, USER_PASSWORD } = process.env;

if (!ADMIN_PASSWORD || !USER_PASSWORD) {
  console.error("Faile .env užpildykite ADMIN_PASSWORD ir USER_PASSWORD");
  process.exit(1);
}

const CATEGORIES = ["Koncertai", "Teatras", "Sportas", "Parodos"];

// ratings: kiek kartų paspausta žvaigždutė
const EVENTS = [
  {
    title: "Džiazo vakaras",
    category: "Koncertai",
    days: 5,
    location: "Katedros aikštė",
    image: "koncertas.jpg",
    status: "approved",
    ratings: 12,
  },
  {
    title: "Spektaklis „Žuvėdra“",
    category: "Teatras",
    days: 9,
    location: "Miesto dramos teatras",
    image: "teatras.jpg",
    status: "approved",
    ratings: 7,
  },
  {
    title: "Miesto bėgimas 10 km",
    category: "Sportas",
    days: 14,
    location: "Vingio parkas",
    image: "begimas.jpg",
    status: "approved",
    ratings: 3,
  },
  {
    title: "Jaunųjų dailininkų paroda",
    category: "Parodos",
    days: 20,
    location: "Miesto galerija",
    image: "paroda.jpg",
    status: "approved",
    ratings: 0,
  },
  {
    title: "Gatvės muzikos festivalis",
    category: "Koncertai",
    days: 30,
    location: "Rotušės aikštė",
    image: "festivalis.jpg",
    status: "pending",
    ratings: 0,
  },
  {
    title: "Krepšinio turnyras",
    category: "Sportas",
    days: 12,
    location: "Sporto arena",
    image: "krepsinis.jpg",
    status: "blocked",
    ratings: 0,
  },
];

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(18, 0, 0, 0);
  return date;
}

async function clearUploads() {
  for (const file of await readdir(UPLOAD_DIR)) {
    if (file !== ".gitkeep") await deleteImage(file);
  }
}

async function insertUser(email, name, password, role) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const [result] = await pool.execute(
    "INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)",
    [email, name, passwordHash, role],
  );
  return result.insertId;
}

// Vaikinės lentelės valomos pirmos, kitaip išoriniai raktai neleistų trinti
for (const table of ["ratings", "events", "categories", "users"]) {
  await pool.query(`DELETE FROM ${table}`);
}
await clearUploads();

await insertUser(
  "admin@renginiai.lt",
  "Administratorius",
  ADMIN_PASSWORD,
  "admin",
);
const userId = await insertUser(
  "jonas@renginiai.lt",
  "Jonas Jonaitis",
  USER_PASSWORD,
  "user",
);

const categoryIds = {};
for (const name of CATEGORIES) {
  const [result] = await pool.execute(
    "INSERT INTO categories (name) VALUES (?)",
    [name],
  );
  categoryIds[name] = result.insertId;
}

for (const event of EVENTS) {
  await copyFile(
    path.join(SEED_IMAGES_DIR, event.image),
    path.join(UPLOAD_DIR, event.image),
  );
  const [result] = await pool.execute(
    `INSERT INTO events (title, category_id, starts_at, location, image_path, status, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      event.title,
      categoryIds[event.category],
      daysFromNow(event.days),
      event.location,
      event.image,
      event.status,
      userId,
    ],
  );
  for (let i = 0; i < event.ratings; i++) {
    await pool.execute("INSERT INTO ratings (event_id) VALUES (?)", [
      result.insertId,
    ]);
  }
}

console.log(
  "Pradiniai duomenys įkelti: admin@renginiai.lt ir jonas@renginiai.lt (slaptažodžiai iš .env)",
);
await pool.end();
