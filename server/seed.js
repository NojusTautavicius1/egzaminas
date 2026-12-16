// Ištrina visus duomenis ir įkelia pradinius: 6 paskyras, 7 kategorijas ir 21 renginį su nuotraukomis.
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

// Visi vartotojai gauna USER_PASSWORD slaptažodį. Mantas užblokuotas,
// todėl jo renginys viešai nerodomas, nors ir patvirtintas.
const USERS = [
  { key: "admin", email: "admin@renginiai.lt", name: "Administratorius", role: "admin" },
  { key: "jonas", email: "jonas@renginiai.lt", name: "Jonas Jonaitis", role: "user" },
  { key: "ruta", email: "ruta@renginiai.lt", name: "Rūta Petrauskienė", role: "user" },
  { key: "tomas", email: "tomas@renginiai.lt", name: "Tomas Kazlauskas", role: "user" },
  { key: "ieva", email: "ieva@renginiai.lt", name: "Ieva Stankevičiūtė", role: "user" },
  { key: "mantas", email: "mantas@renginiai.lt", name: "Mantas Vaitkus", role: "user", blocked: true },
];

const CATEGORIES = ["Koncertai", "Teatras", "Sportas", "Parodos", "Šventės", "Vaikams", "Maistas", "Humoras"];

// days: po kiek dienų nuo šiandien (minusas reiškia, kad jau buvo)
// ratings: kiek kartų paspausta žvaigždutė
const EVENTS = [
  // Jau įvykę: matomi kalendoriuje, bet ne viešame sąraše
  { title: "Kalėdų eglės įžiebimas", category: "Šventės", days: -12, time: "18:00", location: "Katedros aikštė", image: "egle.jpg", status: "approved", author: "ruta", ratings: 41 },
  { title: "Humoro vakaras „Rudens istorijos“", category: "Humoras", days: -8, time: "19:30", location: "Klubas „Tamsta“", image: "humoras.jpg", status: "approved", author: "tomas", ratings: 15 },
  { title: "Muilo gamybos dirbtuvės vaikams", category: "Vaikams", days: -3, time: "12:00", location: "Senamiesčio biblioteka", image: "dirbtuves.jpg", status: "approved", author: "ieva", ratings: 9 },
  { title: "Spektaklis „Mažasis princas“", category: "Teatras", days: -1, time: "18:00", location: "Jaunimo teatras", image: "teatras.jpg", status: "approved", author: "jonas", ratings: 6 },

  // Būsimi ir patvirtinti
  { title: "Kalėdinės mugės atidarymas", category: "Šventės", days: 2, time: "12:00", location: "Rotušės aikštė", image: "muge.jpg", status: "approved", author: "ruta", ratings: 23 },
  { title: "Džiazo vakaras", category: "Koncertai", days: 5, time: "19:00", location: "Katedros aikštė", image: "koncertas.jpg", status: "approved", author: "jonas", ratings: 12 },
  { title: "Kalėdinių dovanų dirbtuvės vaikams", category: "Vaikams", days: 6, time: "10:00", location: "Kultūros centras", image: "dirbtuves.jpg", status: "approved", author: "ieva", ratings: 8 },
  { title: "Gatvės maisto turgus", category: "Maistas", days: 6, time: "13:00", location: "Halės turgus", image: "maistas.jpg", status: "approved", author: "tomas", ratings: 17 },
  { title: "Spektaklis „Žuvėdra“", category: "Teatras", days: 9, time: "18:30", location: "Miesto dramos teatras", image: "teatras.jpg", status: "approved", author: "jonas", ratings: 7 },
  { title: "Kalėdinis gospel koncertas", category: "Koncertai", days: 10, time: "19:00", location: "Šv. Jonų bažnyčia", image: "koncertas.jpg", status: "approved", author: "ruta", ratings: 19 },
  { title: "Miesto bėgimas 10 km", category: "Sportas", days: 14, time: "11:00", location: "Vingio parkas", image: "begimas.jpg", status: "approved", author: "jonas", ratings: 3 },
  { title: "Stand-up vakaras „Metų pabaiga“", category: "Humoras", days: 14, time: "20:00", location: "Klubas „Tamsta“", image: "humoras.jpg", status: "approved", author: "tomas", ratings: 11 },
  { title: "Naujųjų metų sutikimas", category: "Šventės", days: 15, time: "22:00", location: "Katedros aikštė", image: "egle.jpg", status: "approved", author: "ruta", ratings: 27 },
  { title: "Jaunųjų dailininkų paroda", category: "Parodos", days: 20, time: "10:00", location: "Miesto galerija", image: "paroda.jpg", status: "approved", author: "jonas", ratings: 4 },
  { title: "Žiemos krepšinio taurė", category: "Sportas", days: 23, time: "17:00", location: "Sporto arena", image: "krepsinis.jpg", status: "approved", author: "tomas", ratings: 2 },
  { title: "Fotografijos paroda „Miestas naktį“", category: "Parodos", days: 27, time: "12:00", location: "Fotografijos galerija", image: "paroda.jpg", status: "approved", author: "ieva", ratings: 1 },

  // Laukia administratoriaus patvirtinimo
  { title: "Gatvės muzikos festivalis", category: "Koncertai", days: 30, time: "15:00", location: "Rotušės aikštė", image: "festivalis.jpg", status: "pending", author: "jonas", ratings: 0 },
  { title: "Vaikų teatro rytmetis", category: "Vaikams", days: 33, time: "11:00", location: "Lėlių teatras", image: "teatras.jpg", status: "pending", author: "ieva", ratings: 0 },
  { title: "Žiemos maisto festivalis", category: "Maistas", days: 38, time: "12:00", location: "Halės turgus", image: "maistas.jpg", status: "pending", author: "tomas", ratings: 0 },

  // Užblokuotas renginys ir užblokuoto vartotojo renginys
  { title: "Krepšinio turnyras", category: "Sportas", days: 12, time: "18:00", location: "Sporto arena", image: "krepsinis.jpg", status: "blocked", author: "jonas", ratings: 0 },
  { title: "Naktinis vakarėlis prie upės", category: "Koncertai", days: 18, time: "23:00", location: "Neries krantinė", image: "festivalis.jpg", status: "approved", author: "mantas", ratings: 0 },
];

// Pvz. daysFromNow(2, "12:00") = poryt 12:00 vietos laiku
function daysFromNow(days, time) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

async function clearUploads() {
  for (const file of await readdir(UPLOAD_DIR)) {
    if (file !== ".gitkeep") await deleteImage(file);
  }
}

// Vaikinės lentelės valomos pirmos, kitaip išoriniai raktai neleistų trinti
for (const table of ["ratings", "events", "categories", "users"]) {
  await pool.query(`DELETE FROM ${table}`);
}
await clearUploads();

const userIds = {};
for (const user of USERS) {
  const password = user.role === "admin" ? ADMIN_PASSWORD : USER_PASSWORD;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const [result] = await pool.execute(
    "INSERT INTO users (email, name, password_hash, role, is_blocked) VALUES (?, ?, ?, ?, ?)",
    [user.email, user.name, passwordHash, user.role, user.blocked ?? false],
  );
  userIds[user.key] = result.insertId;
}

const categoryIds = {};
for (const name of CATEGORIES) {
  const [result] = await pool.execute(
    "INSERT INTO categories (name) VALUES (?)",
    [name],
  );
  categoryIds[name] = result.insertId;
}

for (const [index, event] of EVENTS.entries()) {
  // Kiekvienas renginys gauna savo failo kopiją: ištrynus vieną renginį,
  // kitų renginių su ta pačia nuotrauka paveikslėliai lieka
  const fileName = `seed-${index + 1}-${event.image}`;
  await copyFile(
    path.join(SEED_IMAGES_DIR, event.image),
    path.join(UPLOAD_DIR, fileName),
  );
  const [result] = await pool.execute(
    `INSERT INTO events (title, category_id, starts_at, location, image_path, status, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      event.title,
      categoryIds[event.category],
      daysFromNow(event.days, event.time),
      event.location,
      fileName,
      event.status,
      userIds[event.author],
    ],
  );
  for (let i = 0; i < event.ratings; i++) {
    await pool.execute("INSERT INTO ratings (event_id) VALUES (?)", [
      result.insertId,
    ]);
  }
}

console.log(
  `Pradiniai duomenys įkelti. Paskyrų: ${USERS.length}, renginių: ${EVENTS.length} (slaptažodžiai iš .env)`,
);
await pool.end();
