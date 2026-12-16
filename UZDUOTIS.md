# Užduotis: miesto renginių WEB programa (analizė ir planas)

Šis failas yra užduoties tiesos šaltinis. Claude Code jį skaito prieš kiekvieną žingsnį. Kiekvienas reikalavimas turi ID. Commit'uose ir PR aprašuose nurodyk ID (pvz. `feat(A4): ...`).

Trukmė: 5 val. Vertinimas: 10 balų. Neišbaigtas gebėjimas = pusė balų, esminė klaida = 0.

## 1. Reikalavimai iš nuotraukų (pažodžiui išanalizuoti)

### Bendra

| ID  | Reikalavimas                                                                   | Kaip įgyvendinam                                        | Kaip patikrinti                            |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------ |
| B1  | WEB programa: gyventojai ir svečiai randa, skelbia ir vertina miesto renginius | 2 dalys: administracinė (Node) + viešoji (React SPA)    | Abi dalys pasileidžia pagal README         |
| B2  | Visa info iš admin srities į viešą perduodama REST API                         | React gauna duomenis tik per GET/POST `/api/...` (JSON) | DevTools → Network: tik `/api/*` užklausos |

### Administracinė sritis

| ID  | Reikalavimas                                                                  | Kaip įgyvendinam                                        | Kaip patikrinti                                                |
| --- | ----------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| A1  | Sukurta naudojant NodeJS                                                      | Express serveris, puslapiai serveryje (EJS + Bootstrap) | `npm run dev` serveryje                                        |
| A2  | Funkcijos prieinamos tik autentifikuotam vartotojui                           | `requireLogin` middleware visiems `/admin/*`            | Atsijungęs atidarai `/admin/events` → nukreipia į prisijungimą |
| A3  | Neautentifikuotam pradiniame puslapyje rodoma prisijungimo forma              | `GET /` → jei nėra sesijos, rodo login formą            | Atidarai http://localhost:3000/ atsijungęs                     |
| A4  | Administratorius patvirtina renginį                                           | status: pending → approved                              | Patvirtintas renginys atsiranda viešoje dalyje                 |
| A5  | Administratorius blokuoja netinkamą turinį                                    | status → blocked                                        | Užblokuotas renginys dingsta iš viešos dalies                  |
| A6  | Administratorius blokuoja vartotojus                                          | `users.is_blocked = 1`                                  | Užblokuotas negali prisijungti, jo renginiai nerodomi viešai   |
| A7  | Administratorius įveda renginių kategorijas                                   | Kategorijų puslapis: sąrašas + pridėjimo forma          | Nauja kategorija matosi formoje ir viešame filtre              |
| A8  | Vartotojas prideda renginį: pavadinimas, kategorija, laikas, vieta, nuotrauka | Forma su `multipart/form-data`, nuotrauka per multer    | Įkeltas renginys yra DB, nuotrauka `uploads/`                  |
| A9  | Vartotojas koreguoja savo renginius                                           | Redagavimo forma, savininko patikra                     | Kito vartotojo renginio ID URL'e → 403                         |
| A10 | Vartotojas ištrina savo renginius                                             | `POST /admin/events/:id/delete` + savininko patikra     | Ištrintas dingsta, nuotraukos failas irgi                      |
| A11 | Admin sąsajai galima Bootstrap šablonai                                       | Bootstrap 5 per CDN arba node_modules                   | Vizualiai tvarkinga                                            |

### Viešoji sritis

| ID  | Reikalavimas                                                                        | Kaip įgyvendinam                                         | Kaip patikrinti                                    |
| --- | ----------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------- |
| V1  | HTML5, CSS ir/ar Bootstrap, JavaScript, React                                       | Vite + React + Bootstrap                                 | `npm run dev` kliente                              |
| V2  | Paieška filtru pagal kategoriją ir renginio laiką                                   | `<select>` kategorijai + data nuo/iki                    | Filtras keičia sąrašą be puslapio perkrovimo       |
| V3  | Renginiai atvaizduojami kaip dizaino prototipe                                      | ⚠️ Prototipo nuotraukose nėra. Žr. „Atviri klausimai“    | Palyginti su prototipu egzamine                    |
| V4  | Įvertinimas paspaudus žvaigždutę kortelės dešinėje, išsaugomas DB                   | `POST /api/events/:id/rate` → įrašas `ratings` lentelėje | Paspaudus skaičius padidėja, po perkrovimo išlieka |
| V5  | Kortelės dešinėje virš žvaigždutės rodomas bendras reitingas (paspaudimų skaičius*) | `COUNT(ratings)` grąžinamas su renginiu                  | Skaičius virš ★                                    |
| V6  | SPA: visas funkcionalumas viename puslapyje, duomenys be perkrovimo                 | Vienas React puslapis, fetch                             | Network: nėra document perkrovimo                  |
| V7  | Suderinama su išmaniaisiais                                                         | Bootstrap grid, testuota 375px pločiu                    | DevTools mobile view                               |

\* Nuotraukoje sakinys nukirptas („(paspaudimų ...“). Interpretuojam kaip paspaudimų skaičių. Egzamine pasitikrink.

### Užduoties etapai (lentelė iš 2 psl.)

| ID  | Etapas                                                                        | Susiję          |
| --- | ----------------------------------------------------------------------------- | --------------- |
| E1  | Sukurti naują projektą                                                        | struktūra, git  |
| E2  | Sukurti DB (SQL: modeliai ir ryšiai)                                          | `db/schema.sql` |
| E3  | Admin vartotojo sąsaja                                                        | A1, A11         |
| E4  | Naujo renginio puslapis, išsaugojimas DB, formos validacija                   | A8              |
| E5  | Renginių valdymo puslapis: šalinti, keisti                                    | A9, A10, A4, A5 |
| E6  | API paieškai pagal prototipo kriterijus ir įvertinimui                        | B2, V2, V4      |
| E7  | Registracija, slaptažodis ne plain text                                       | bcrypt          |
| E8  | Prisijungimas: autentifikacija ir autorizacija                                | sesija + rolės  |
| E9  | Viešoji sąsaja: mobili, SPA                                                   | V6, V7          |
| E10 | Viešas funkcionalumas: paieška ir įvertinimas                                 | V2, V4, V5      |
| E11 | Kodas GitHub'e, README.md: kaip paleisti + prisijungimo duomenys abiem dalims | README          |

### Reikalinga aplinka (iš užduoties)

Linux arba Windows 10/11, VS Code, MySQL serveris, Git, Node.js, NPM. (Apache/Nginx nebūtinas, Express pats yra web serveris.)

## 2. Vertinimas → kur dedam pastangas

| Kriterijus           | Balai | Ką vertintojas tikriausiai žiūrės                                            |
| -------------------- | ----- | ---------------------------------------------------------------------------- |
| 1. DB projektavimas  | 2     | Lentelės, ryšiai (FK), tipai, NOT NULL, UNIQUE, ON DELETE, slaptažodžio hash |
| 2. Admin funkcijos   | 3     | A2–A10, E4 validacija, E7–E8                                                 |
| 3. Kliento funkcijos | 3     | V2, V4–V7                                                                    |
| 4. GitHub            | 1     | Repo, prasmingi commit'ai, README su paleidimu ir prisijungimais             |
| Refleksija           | 1     | Sąžiningas įsivertinimas (REFLEKSIJA.md)                                     |

Jei trūksta laiko, aukoji tokia tvarka (paskutinis aukojamas pirmas): dizaino blizginimas → kategorijų redagavimas/trynimas → vartotojų sąrašo patogumai. Niekada neaukoji: hash, autorizacijos patikros, validacijos, README, refleksijos.

## 3. Sprendimai (patvirtink prieš pradedant)

| #   | Sprendimas                                                         | Kodėl                                                                                                                                           | Alternatyva                                                         |
| --- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| S1  | MySQL, ne MongoDB                                                  | Užduotis prašo modelių ir ryšių, DB projektavimas = 2 balai, SQL ryšius parodo aiškiausiai                                                      | MongoDB + Mongoose (ryšiai per ref)                                 |
| S2  | Admin = Express + EJS + Bootstrap, sesijos (express-session)       | Raidiškai „sukurta naudojant NodeJS“, „pradiniame puslapyje login forma“, Bootstrap šablonai. Sesija paprasčiau ir saugiau nei JWT localStorage | Admin kaip React + JWT (daugiau darbo, bet tik kurso technologijos) |
| S3  | Viešoji = Vite + React + Bootstrap, be react-router                | Vienas puslapis = SPA, nereikia maršrutų                                                                                                        | —                                                                   |
| S4  | React kalba su API per Vite proxy (`/api` → :3000)                 | Nereikia cors bibliotekos                                                                                                                       | cors paketas                                                        |
| S5  | Vartotojo redaguotas renginys grįžta į pending                     | Kitaip vartotojas galėtų po patvirtinimo pakeisti turinį į netinkamą                                                                            | Palikti approved                                                    |
| S6  | Kiekvienas ★ paspaudimas = 1 įrašas `ratings` lentelėje            | Užduotis kalba apie paspaudimus. Lentelė = geresnis DB dizainas nei skaitliukas                                                                 | `rating_count` stulpelis                                            |
| S7  | Viešai rodomi tik approved renginiai, kurių autorius neužblokuotas | Logiška moderacija                                                                                                                              | —                                                                   |
| S8  | Validacija serveryje (privaloma) + HTML5 atributai formoje         | Kliento validacija apeinama, serverio ne                                                                                                        | express-validator (papildoma biblioteka)                            |

**Patvirtinta 2026-12-16:** S1–S8 ir bibliotekos „taip“. Papildomi sprendimai:

| #   | Sprendimas                                                                                                | Kodėl                                                                           |
| --- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| S9  | ★ vieną kartą per naršyklę: React paspaustų renginių ID saugo localStorage ir mygtuką išjungia            | Užduotis nereikalauja paskyrų lankytojams, o neribotas spaudimas būtų beprasmis |
| S10 | Seed slaptažodžiai iš `.env` (`ADMIN_PASSWORD`, `USER_PASSWORD`)                                          | Slaptažodžių nėra kode ir git'e                                                 |
| S11 | Klaidų middleware: sugadintas JSON → 400, netikėta klaida → 500, API visada `{ message, errors }`         | Variante sugadintas JSON grąžino 500                                            |
| S12 | Nuotraukos turinio patikra pagal pirmus baitus (JPG/PNG/WEBP), ne tik pagal plėtinį                       | Pervadintas `.html` į `.png` neturi praeiti                                     |
| S13 | Prisijungimo bandymų riba: 5 nesėkmės iš eilės tam el. paštui → 15 min. pauzė (atmintyje, be bibliotekos) | Slaptažodžio negalima spėlioti be ribos                                         |

### Bibliotekos (patvirtinta)

- server: express, mysql2, bcrypt, express-session, ejs, multer (dotenv ir nodemon nereikia: Node 24 turi `--env-file` ir `--watch`)
- client: react, react-dom, bootstrap (Vite šablonas)
- testai: `node:test` ir `fetch` (įdiegti Node 24, papildomų paketų nereikia)

## 4. Duomenų bazė

```
users       1 ──< events >── 1  categories
                    │
                    └──< ratings
```

| Lentelė    | Stulpeliai                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| users      | id PK, email UNIQUE NOT NULL, name NOT NULL, password_hash NOT NULL, role ENUM('admin','user') DEFAULT 'user', is_blocked BOOLEAN DEFAULT 0, created_at                                                                                                                     |
| categories | id PK, name UNIQUE NOT NULL                                                                                                                                                                                                                                                 |
| events     | id PK, title NOT NULL, category_id FK → categories (ON DELETE RESTRICT), starts_at DATETIME NOT NULL, location NOT NULL, image_path NOT NULL, status ENUM('pending','approved','blocked') DEFAULT 'pending', user_id FK → users (ON DELETE CASCADE), created_at, updated_at |
| ratings    | id PK, event_id FK → events (ON DELETE CASCADE), created_at                                                                                                                                                                                                                 |

Indeksai: `events(status, starts_at)`, `events(category_id)`, `ratings(event_id)`. Charset: utf8mb4 (lietuviškos raidės). Seed: per Node skriptą `npm run seed` (nes slaptažodžius reikia hash'inti bcrypt'u). Admin + 1 vartotojas + 4 kategorijos + ~6 renginiai su nuotraukomis.

## 5. Maršrutai

### Admin (EJS, sesija)

| Metodas   | Kelias                                   | Kas gali                                                  |
| --------- | ---------------------------------------- | --------------------------------------------------------- |
| GET       | `/`                                      | visi: login forma arba nukreipimas į `/admin/events`      |
| GET/POST  | `/register`                              | visi                                                      |
| POST      | `/login`, `/logout`                      | visi / prisijungę                                         |
| GET       | `/admin/events`                          | user: savo renginiai; admin: visi + filtras pagal statusą |
| GET/POST  | `/admin/events/new`                      | user                                                      |
| GET/POST  | `/admin/events/:id/edit`                 | savininkas                                                |
| POST      | `/admin/events/:id/delete`               | savininkas (ir admin)                                     |
| POST      | `/admin/events/:id/status`               | admin (approved / blocked)                                |
| GET/POST  | `/admin/categories`                      | admin                                                     |
| GET, POST | `/admin/users`, `/admin/users/:id/block` | admin (savęs blokuoti negali)                             |

### Viešas REST API (JSON)

| Metodas | Kelias                              | Atsakymas                                                                                              |
| ------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| GET     | `/api/categories`                   | `[{id, name}]`                                                                                         |
| GET     | `/api/events?categoryId=&from=&to=` | `[{id, title, category, startsAt, location, imageUrl, rating}]`, tik patvirtinti, rikiuota pagal laiką |
| POST    | `/api/events/:id/rate`              | `{id, rating}`; 404 jei renginys nepatvirtintas ar neegzistuoja                                        |

Klaidos visada `{ "message": "tekstas", "errors": { "laukas": "tekstas" } }` (pagal skillą `kodo-kokybe`) su teisingu statuso kodu (400, 401, 403, 404, 500).

## 6. Projekto struktūra

```
renginiai/
├── README.md
├── UZDUOTIS.md            ← šis failas
├── PROMPTAI.md
├── .gitignore             ← node_modules, .env, dist, uploads/*
├── db/schema.sql
├── docs/                  ← ekrano nuotraukos README failui
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── seed.js            ← npm run seed: paskyros, kategorijos, renginiai, nuotraukos
│   ├── seed-images/       ← seed renginių nuotraukos
│   ├── uploads/.gitkeep
│   ├── public/admin.css   ← Bootstrap spalvų pakeitimai
│   ├── tests/api.test.js  ← node:test, atskira DB renginiai_test
│   └── src/
│       ├── app.js         ← Express nustatymai (testai jį naudoja be listen)
│       ├── server.js      ← app.listen
│       ├── db.js          ← mysql2 pool
│       ├── middleware/auth.js    ← loadUser, requireLogin, requireAdmin
│       ├── middleware/errors.js  ← HttpError, 404, vienas klaidų tvarkytojas
│       ├── middleware/id.js      ← ID patikra (abc → 400)
│       ├── middleware/upload.js  ← multer atmintyje, tipas pagal pirmus baitus, ≤ 2 MB
│       ├── validators/event.js   ← readEventForm, validateEvent
│       ├── routes/auth.js        ← /, /login, /register, /logout
│       ├── routes/events.js      ← /admin/events
│       ├── routes/categories.js  ← /admin/categories
│       ├── routes/users.js       ← /admin/users
│       ├── routes/api.js         ← /api
│       └── views/ (partials, login, register, events, event-form, categories, users, error)
└── client/
    ├── package.json
    ├── vite.config.js     ← proxy /api ir /uploads
    └── src/
        ├── main.jsx
        ├── App.jsx        ← būsena: filtrai, kategorijos, renginiai, įvertinti ID
        ├── api.js         ← getCategories, getEvents, rateEvent
        ├── format.js      ← datos ir „1 įvertinimas, 2 įvertinimai“
        ├── styles.css
        └── components/ Filters.jsx, EventList.jsx, EventCard.jsx
```

## Būsena (2026-12-16)

- [x] B1, B2: dvi dalys, vieša gauna duomenis tik per `/api`
- [x] A1–A11: patikrinta naršyklėje ir `curl` (teisės, 403, 404, 409, validacija, nuotraukos)
- [x] V1, V2, V4–V7: filtrai be perkrovimo, ★ išsaugoma DB, 375 px be horizontalaus slinkimo
- [ ] V3: prototipo nėra, kortelė padaryta pagal 8 skyriaus 1 punktą
- [x] E1–E11: README patikrintas naujame klone, 10 testų praeina, kodas GitHub'e
- [x] Refleksija: REFLEKSIJA.md

## 7. Laiko planas (5 val.)

| Laikas    | Darbas                                                                                        | Commit                |
| --------- | --------------------------------------------------------------------------------------------- | --------------------- |
| 0:00–0:15 | Perskaityti užduotį, paprašyti prototipo, sukurti repo, struktūrą, .gitignore, README skeletą | chore(E1)             |
| 0:15–0:40 | schema.sql, db.js, seed.js                                                                    | feat(E2)              |
| 0:40–1:20 | Registracija, prisijungimas, atsijungimas, middleware, layout su Bootstrap                    | feat(E7,E8,A2,A3)     |
| 1:20–2:00 | Renginio kūrimas su nuotrauka ir validacija                                                   | feat(E4,A8)           |
| 2:00–2:30 | Valdymas: sąrašas, redagavimas, trynimas, admin patvirtinimas/blokavimas                      | feat(E5,A4,A5,A9,A10) |
| 2:30–2:45 | Kategorijos, vartotojų blokavimas                                                             | feat(A6,A7)           |
| 2:45–3:10 | Viešas API + rankinis patikrinimas naršyklėje                                                 | feat(E6)              |
| 3:10–4:10 | React SPA: filtrai, kortelės, ★                                                               | feat(E9,E10)          |
| 4:10–4:30 | Mobilus vaizdas, klaidų/tuščios būsenos                                                       | style(V7)             |
| 4:30–4:50 | README, švarus paleidimas iš naujo klono                                                      | docs(E11)             |
| 4:50–5:00 | Refleksija, galutinis push                                                                    | docs: refleksija      |

## 8. Atviri klausimai egzamine

1. Kur dizaino prototipas? (V3, E6 kriterijai priklauso nuo jo). Jei jo nėra, kortelė: nuotrauka kairėje, info viduryje, reitingas ir ★ dešinėje.
2. Nukirptas sakinys po V5: ar reitingas = paspaudimų skaičius?
3. Ar galima naudoti EJS ir express-session (S2)?
4. Ar vienas viešas lankytojas gali spausti ★ kelis kartus? (Kol neatsakyta: S9.)

## 9. Refleksijos šablonas (REFLEKSIJA.md)

1. Ką padariau (pagal kriterijus 1–4) ir kas veikia
2. Ko nespėjau / kas veikia iš dalies, ir kodėl
3. Kokius sprendimus priėmiau ir kodėl (S1–S8)
4. Kas buvo sunkiausia
5. Ką daryčiau kitaip
6. Savo balų įvertinimas pagal lentelę (2 skyrius)
