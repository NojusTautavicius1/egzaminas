import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import mysql from "mysql2/promise";

const TEST_DB = "renginiai_test";
process.env.DB_NAME = TEST_DB;
const { default: app } = await import("../src/app.js");
const { pool } = await import("../src/db.js");

const DAY_MS = 24 * 60 * 60 * 1000;

let server;
let ids;

function daysFromNow(days) {
  return new Date(Date.now() + days * DAY_MS);
}

function toDateParam(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

async function api(method, url, { body, headers } = {}) {
  const response = await fetch(
    `http://localhost:${server.address().port}/api${url}`,
    {
      method,
      headers,
      body,
    },
  );
  return { status: response.status, body: await response.json() };
}

async function insertUser(email, isBlocked = false) {
  const [result] = await pool.execute(
    "INSERT INTO users (email, name, password_hash, is_blocked) VALUES (?, ?, ?, ?)",
    [email, "Testas", "x".repeat(60), isBlocked],
  );
  return result.insertId;
}

async function insertEvent(
  title,
  { categoryId, userId, days, status = "approved", ratings = 0 },
) {
  const [result] = await pool.execute(
    `INSERT INTO events (title, category_id, starts_at, location, image_path, status, user_id)
     VALUES (?, ?, ?, 'Aikštė', 'a.jpg', ?, ?)`,
    [title, categoryId, daysFromNow(days), status, userId],
  );
  for (let i = 0; i < ratings; i++) {
    await pool.execute("INSERT INTO ratings (event_id) VALUES (?)", [
      result.insertId,
    ]);
  }
  return result.insertId;
}

before(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });
  const schema = await readFile(
    path.join(import.meta.dirname, "../../db/schema.sql"),
    "utf8",
  );
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS ${TEST_DB}; USE ${TEST_DB}; ${schema}`,
  );
  await connection.end();
  server = app.listen(0);
});

after(async () => {
  server.close();
  await pool.end();
});

beforeEach(async () => {
  for (const table of ["ratings", "events", "categories", "users"]) {
    await pool.query(`DELETE FROM ${table}`);
  }
  const userId = await insertUser("autorius@test.lt");
  const blockedUserId = await insertUser("blokuotas@test.lt", true);
  const [concerts] = await pool.execute(
    "INSERT INTO categories (name) VALUES ('Koncertai')",
  );
  const [sports] = await pool.execute(
    "INSERT INTO categories (name) VALUES ('Sportas')",
  );
  const concertsId = concerts.insertId;
  const sportsId = sports.insertId;

  ids = {
    concertsId,
    sportsId,
    concert: await insertEvent("Koncertas", {
      categoryId: concertsId,
      userId,
      days: 3,
      ratings: 2,
    }),
    run: await insertEvent("Bėgimas", {
      categoryId: sportsId,
      userId,
      days: 10,
    }),
    pending: await insertEvent("Laukiantis", {
      categoryId: concertsId,
      userId,
      days: 4,
      status: "pending",
    }),
    blocked: await insertEvent("Užblokuotas", {
      categoryId: concertsId,
      userId,
      days: 5,
      status: "blocked",
    }),
    past: await insertEvent("Praėjęs", {
      categoryId: concertsId,
      userId,
      days: -2,
    }),
    byBlockedUser: await insertEvent("Blokuoto autoriaus", {
      categoryId: concertsId,
      userId: blockedUserId,
      days: 6,
    }),
  };
});

test("viešai rodomi tik patvirtinti būsimi neužblokuotų autorių renginiai, surikiuoti pagal laiką", async () => {
  const { status, body } = await api("GET", "/events");

  assert.equal(status, 200);
  assert.deepEqual(
    body.map((event) => event.title),
    ["Koncertas", "Bėgimas"],
  );
});

test("renginys grąžinamas be vidinių laukų, su reitingu ir nuotraukos adresu", async () => {
  const { body } = await api("GET", "/events");

  assert.deepEqual(Object.keys(body[0]).sort(), [
    "category",
    "id",
    "imageUrl",
    "location",
    "rating",
    "startsAt",
    "title",
  ]);
  assert.equal(body[0].category, "Koncertai");
  assert.equal(body[0].imageUrl, "/uploads/a.jpg");
  assert.equal(body[0].rating, 2);
});

test("filtras pagal kategoriją", async () => {
  const { body } = await api("GET", `/events?categoryId=${ids.sportsId}`);

  assert.deepEqual(
    body.map((event) => event.title),
    ["Bėgimas"],
  );
});

test("filtras pagal datą: nuo ir iki įskaitytinai", async () => {
  const onlyRun = await api(
    "GET",
    `/events?from=${toDateParam(daysFromNow(5))}`,
  );
  const onlyConcert = await api(
    "GET",
    `/events?to=${toDateParam(daysFromNow(3))}`,
  );

  assert.deepEqual(
    onlyRun.body.map((event) => event.title),
    ["Bėgimas"],
  );
  assert.deepEqual(
    onlyConcert.body.map((event) => event.title),
    ["Koncertas"],
  );
});

test("blogi filtrai grąžina 400", async () => {
  const badQueries = [
    "categoryId=abc",
    "categoryId=-1",
    "from=2026-02-31",
    "to=rytoj",
    "from=2027-01-10&to=2027-01-01",
  ];
  for (const query of badQueries) {
    const { status, body } = await api("GET", `/events?${query}`);
    assert.equal(status, 400, `?${query} turėjo grąžinti 400`);
    assert.ok(body.message, `?${query} neturi pranešimo`);
  }
});

test("žvaigždutė padidina reitingą ir jis išsaugomas", async () => {
  const rated = await api("POST", `/events/${ids.concert}/rate`);
  const { body } = await api("GET", "/events");

  assert.equal(rated.status, 201);
  assert.deepEqual(rated.body, { id: ids.concert, rating: 3 });
  assert.equal(body.find((event) => event.id === ids.concert).rating, 3);
});

test("nerodomo viešai renginio įvertinti negalima", async () => {
  for (const name of ["pending", "blocked", "past", "byBlockedUser"]) {
    const { status } = await api("POST", `/events/${ids[name]}/rate`);
    assert.equal(status, 404, `${name} turėjo grąžinti 404`);
  }
  const [[{ count }]] = await pool.query(
    "SELECT COUNT(*) AS count FROM ratings",
  );
  assert.equal(count, 2);
});

test("neegzistuojantis renginys 404, neteisingas ID 400", async () => {
  assert.equal((await api("POST", "/events/999999/rate")).status, 404);
  assert.equal((await api("POST", "/events/abc/rate")).status, 400);
});

test("sugadintas JSON grąžina 400, o ne 500", async () => {
  const { status } = await api("POST", `/events/${ids.concert}/rate`, {
    body: "{bad",
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(status, 400);
});

test("kategorijų sąrašas surikiuotas pagal pavadinimą", async () => {
  const { body } = await api("GET", "/categories");

  assert.deepEqual(body, [
    { id: ids.concertsId, name: "Koncertai" },
    { id: ids.sportsId, name: "Sportas" },
  ]);
});
