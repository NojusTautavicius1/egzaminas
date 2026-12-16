# Miesto renginiai

WEB programa, kurioje gyventojai ir svečiai randa, skelbia ir vertina miesto renginius. Ją sudaro dvi dalys:

- **Administravimas** (Node.js, Express, EJS, Bootstrap). Vartotojai registruojasi ir skelbia renginius, o administratorius juos tvirtina, blokuoja ir tvarko kategorijas bei vartotojus.
- **Vieša dalis** (React SPA). Patvirtinti renginiai filtruojami pagal kategoriją ir datą ir vertinami žvaigždute. Duomenys gaunami tik per REST API.

![Vieša dalis](docs/viesa-dalis.png)

![Administravimas](docs/administravimas.png)

## Ko reikia

- Node.js 24 arba naujesnė (naudojami `--env-file` ir `--watch`, todėl `dotenv` ir `nodemon` nereikia)
- MySQL 8

## Paleidimas

Komandos rašytos Git Bash terminalui. Windows PowerShell lange vietoj `npm` gali tekti rašyti `npm.cmd`, o vietoj `cp` naudoti `copy`.

```bash
git clone https://github.com/NojusTautavicius1/egzaminas.git
cd egzaminas

# 1. Duomenų bazė ir lentelės
mysql -u root -e "CREATE DATABASE renginiai CHARACTER SET utf8mb4 COLLATE utf8mb4_lithuanian_ci"
mysql -u root renginiai -e "source db/schema.sql"

# 2. Serveris (administravimas ir API)
cd server
cp .env.example .env        # užpildykite SESSION_SECRET, ADMIN_PASSWORD, USER_PASSWORD
npm install
npm run seed                # ištrina visus duomenis ir įkelia pradinius
npm run dev                 # http://localhost:3000

# 3. Vieša dalis (kitame terminale, iš projekto šakninio aplanko)
cd client
npm install
npm run dev                 # http://localhost:5173
```

| Adresas               | Kas ten                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------- |
| http://localhost:3000 | Administravimas: prisijungimo forma, po prisijungimo renginių valdymas                      |
| http://localhost:5173 | Vieša dalis (React). Vite `/api` ir `/uploads` užklausas perduoda serveriui į 3000 prievadą |

Testai (sukuria atskirą bazę `renginiai_test`, tikrų duomenų neliečia):

```bash
cd server
npm test
```

## `.env` kintamieji (`server/.env`)

| Kintamasis               | Paskirtis                                                 | Pavyzdys                                     |
| ------------------------ | --------------------------------------------------------- | -------------------------------------------- |
| `PORT`                   | Serverio prievadas                                        | `3000`                                       |
| `DB_HOST`, `DB_PORT`     | MySQL adresas                                             | `127.0.0.1`, `3306`                          |
| `DB_USER`, `DB_PASSWORD` | MySQL vartotojas ir slaptažodis                           | `root`, tuščias                              |
| `DB_NAME`                | Duomenų bazė                                              | `renginiai`                                  |
| `SESSION_SECRET`         | Sesijos slapuko parašo raktas, ilgas atsitiktinis tekstas | `node -e "console.log(crypto.randomUUID())"` |
| `ADMIN_PASSWORD`         | Seed administratoriaus slaptažodis, bent 8 simboliai      | savo                                         |
| `USER_PASSWORD`          | Seed vartotojo slaptažodis, bent 8 simboliai              | savo                                         |

Be `SESSION_SECRET` ar duomenų bazės nustatymų serveris nepasileidžia ir parašo, ko trūksta.

## Prisijungimo duomenys

Paskyras sukuria `npm run seed`. Slaptažodžiai yra ne kode, o jūsų `server/.env` faile.

| Dalis           | El. paštas           | Slaptažodis              | Rolė             |
| --------------- | -------------------- | ------------------------ | ---------------- |
| Administravimas | `admin@renginiai.lt` | `ADMIN_PASSWORD` reikšmė | administratorius |
| Administravimas | `jonas@renginiai.lt` | `USER_PASSWORD` reikšmė  | vartotojas       |
| Administravimas | `ruta@`, `tomas@`, `ieva@renginiai.lt` | `USER_PASSWORD` reikšmė | vartotojai |
| Administravimas | `mantas@renginiai.lt` | `USER_PASSWORD` reikšmė | užblokuotas vartotojas |
| Vieša dalis     | prisijungti nereikia |                          | lankytojas       |

Naują vartotojo paskyrą galima susikurti per „Užsiregistruokite“ prisijungimo puslapyje.

## Rolės ir teisės

Teises tikrina serveris. Neprisijungęs nukreipiamas į prisijungimo formą, neturintis teisės gauna 403.

| Veiksmas                                             | Lankytojas | Vartotojas | Administratorius |
| ---------------------------------------------------- | ---------- | ---------- | ---------------- |
| Matyti patvirtintus renginius, filtruoti, vertinti ★ | taip       | taip       | taip             |
| Kurti renginį                                        | ne         | taip       | taip             |
| Redaguoti savo renginį (grįžta laukti patvirtinimo)  | ne         | taip       | taip             |
| Ištrinti renginį                                     | ne         | tik savo   | bet kurį         |
| Tvirtinti ir blokuoti renginius                      | ne         | ne         | taip             |
| Kurti ir trinti kategorijas                          | ne         | ne         | taip             |
| Blokuoti vartotojus (ne save)                        | ne         | ne         | taip             |

## Viešas REST API

Atsakymai JSON. Klaidos visada `{ "message": "...", "errors": { "laukas": "..." } }` su statuso kodu 400, 404 arba 500.

| Metodas | Adresas                             | Ką daro                                                                                                                                                                                                                           |
| ------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET     | `/api/categories`                   | Kategorijų sąrašas `[{ id, name }]`                                                                                                                                                                                               |
| GET     | `/api/events?categoryId=&from=&to=` | Patvirtinti būsimi renginiai, kurių autorius neužblokuotas, surikiuoti pagal laiką: `[{ id, title, category, startsAt, location, imageUrl, rating }]`. Filtrai neprivalomi, datos formatu `MMMM-MM-DD`, bloga reikšmė grąžina 400 |
| POST    | `/api/events/:id/rate`              | Prideda vieną įvertinimą, grąžina `{ id, rating }` (201). Nerodomam ar neegzistuojančiam renginiui 404                                                                                                                            |

Pavyzdys:

```bash
curl "http://localhost:3000/api/events?categoryId=3&from=2026-12-24&to=2026-12-31"
# [{"id":3,"title":"Miesto bėgimas 10 km","category":"Sportas","startsAt":"2026-12-30T16:00:00.000Z",
#   "location":"Vingio parkas","imageUrl":"/uploads/begimas.jpg","rating":3}]
```

## Administravimo maršrutai

| Metodas   | Adresas                                                  | Kas gali                                                                      |
| --------- | -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| GET       | `/`                                                      | Prisijungimo forma, prisijungusį nukreipia į `/admin/events`                  |
| GET, POST | `/register`                                              | Visi                                                                          |
| POST      | `/login`, `/logout`                                      | Visi / prisijungę                                                             |
| GET       | `/admin/events`                                          | Vartotojas mato savo renginius, administratorius visus su filtru pagal būseną |
| GET, POST | `/admin/events/new`                                      | Prisijungę                                                                    |
| GET, POST | `/admin/events/:id/edit`                                 | Savininkas                                                                    |
| POST      | `/admin/events/:id/delete`                               | Savininkas arba administratorius                                              |
| POST      | `/admin/events/:id/status`                               | Administratorius (`approved` arba `blocked`)                                  |
| GET, POST | `/admin/categories`, POST `/admin/categories/:id/delete` | Administratorius                                                              |
| GET       | `/admin/users`, POST `/admin/users/:id/block`            | Administratorius                                                              |

## Duomenų bazė

```mermaid
erDiagram
    users ||--o{ events : "skelbia"
    categories ||--o{ events : "grupuoja"
    events ||--o{ ratings : "gauna"

    users {
        int id PK
        varchar email UK
        varchar name
        char password_hash
        enum role "admin, user"
        boolean is_blocked
        datetime created_at
    }
    categories {
        int id PK
        varchar name UK
    }
    events {
        int id PK
        varchar title
        int category_id FK
        datetime starts_at
        varchar location
        varchar image_path
        enum status "pending, approved, blocked"
        int user_id FK
        datetime created_at
        datetime updated_at
    }
    ratings {
        int id PK
        int event_id FK
        datetime created_at
    }
```

- Ištrynus vartotoją, jo renginiai ištrinami kartu (`ON DELETE CASCADE`).
- Kategorijos, kuri turi renginių, ištrinti negalima (`ON DELETE RESTRICT`, programa parodo klaidą).
- Kiekvienas ★ paspaudimas yra viena `ratings` eilutė, todėl reitingas yra `COUNT`. Ištrynus renginį, jo įvertinimai ištrinami kartu.
- Slaptažodis saugomas tik kaip `bcrypt` maiša. Visos užklausos su `?` parametrais.

Schema su paaiškinimais: [db/schema.sql](db/schema.sql).

## Struktūra

```
db/schema.sql                 lentelės ir ryšiai
server/
  seed.js                     pradiniai duomenys (nuotraukos iš seed-images/)
  src/server.js               paleidimas ir .env patikra
  src/app.js                  Express nustatymai, sesija, maršrutų prijungimas
  src/db.js                   MySQL ryšių telkinys
  src/middleware/             auth (sesija, rolės), upload (nuotraukos), errors, id
  src/validators/event.js     renginio formos taisyklės vienoje vietoje
  src/routes/                 auth, events, categories, users, api
  src/views/                  EJS puslapiai
  tests/api.test.js           API testai (node:test)
client/
  src/App.jsx                 būsena: filtrai, kategorijos, renginiai, įvertinti renginiai
  src/api.js                  visos užklausos į serverį
  src/components/             Filters, EventList, EventCard
```

## Kas padaryta pagal vertinimo kriterijus

| Kriterijus               | Kas padaryta                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DB projektavimas         | 4 lentelės, išoriniai raktai su apgalvotu `ON DELETE`, `UNIQUE`, `NOT NULL`, `ENUM` būsenoms, indeksas viešai paieškai, `utf8mb4`                                                                                                                       |
| Administravimo funkcijos | Registracija ir prisijungimas (bcrypt, sesija, 5 nesėkmingi bandymai = 15 min. pauzė), renginio kūrimas su nuotrauka ir serverio validacija, redagavimas ir trynimas su savininko patikra, tvirtinimas ir blokavimas, kategorijos, vartotojų blokavimas |
| Kliento funkcijos        | SPA be perkrovimo, filtrai pagal kategoriją ir datą (išlieka adrese), reitingas ir ★ kortelės dešinėje, įvertinimas įrašomas į DB, būsenos „kraunama“, „klaida“, „nerasta“, patikrinta 375 px pločiu                                                    |
| GitHub                   | Commit'ai po kiekvieno žingsnio, README su paleidimu ir prisijungimo duomenimis                                                                                                                                                                         |

## Žinomi apribojimai

- Dizaino prototipo užduotyje nebuvo, todėl renginys rodomas eilute: data kairėje, tada nuotrauka, informacija, o reitingas ir žvaigždutė dešinėje.
- Vienas įvertinimas renginiui saugomas naršyklės `localStorage`. Išvalius naršyklės duomenis galima įvertinti dar kartą, nes lankytojai neturi paskyrų.
- Sesijos ir nesėkmingų prisijungimų skaitiklis laikomi serverio atmintyje: perkrovus serverį reikia prisijungti iš naujo.
- Viešai rodomi tik dar neįvykę renginiai.
- Administravimo lentelės telefone slenka horizontaliai savo rėmelyje.

## Nuotraukų šaltiniai

Pradinių renginių nuotraukos (`server/seed-images/`) paimtos iš Wikimedia Commons:

| Failas           | Autorius           | Licencija    | Šaltinis                                                                                          |
| ---------------- | ------------------ | ------------ | ------------------------------------------------------------------------------------------------- |
| `begimas.jpg`    | Wil540 art         | CC BY 4.0    | [Runners NYC Marathon](https://commons.wikimedia.org/wiki/File:Runners_NYC_Marathon_Clinton_Hill_2024.jpg) |
| `festivalis.jpg` | Powermelon         | CC0          | [Street Musician's Day, 2008](https://commons.wikimedia.org/wiki/File:Vidas_Bareikis_@_Street_Musician%27s_Day,_2008.jpg) |
| `teatras.jpg`    | MichalPL           | CC BY-SA 4.0 | [Nowy Theatre in Zabrze](https://commons.wikimedia.org/wiki/File:Main_stage_in_Nowy_Theatre_in_Zabrze,_June_2021.jpg) |
| `krepsinis.jpg`  | Jeremy Nacario     | CC BY-SA 4.0 | [Street Basketball](https://commons.wikimedia.org/wiki/File:Street_Basketball.JPG)                |
| `paroda.jpg`     | MaolOeun Sumiaseo  | CC BY-SA 4.0 | [Art painting exhibition hall](https://commons.wikimedia.org/wiki/File:HKCL_%E9%A6%99%E6%B8%AF%E4%B8%AD%E5%A4%AE%E5%9C%96%E6%9B%B8%E9%A4%A8_CWB_%E9%8A%85%E9%91%BC%E7%81%A3_Causeway_Bay_art_painting_exhibition_hall_interior_n_visitors_January_2019_SSG_01.jpg) |
| `egle.jpg`       | Pofka              | CC BY-SA 4.0 | [Christmas tree, Vilnius Cathedral Square](https://commons.wikimedia.org/wiki/File:Christmas_tree_(Vilnius_Cathedral_Square,_2019).jpg) |
| `muge.jpg`       | Dietmar Rabich     | CC BY-SA 4.0 | [Weihnachtsmarkt am Münsterplatz, Bonn](https://commons.wikimedia.org/wiki/File:Bonn,_Weihnachtsmarkt_am_M%C3%BCnsterplatz_--_2023_--_1577.jpg) |
| `dirbtuves.jpg`  | Shixart1985        | CC BY 2.0    | [Craft workshop for children](https://commons.wikimedia.org/wiki/File:Craft_activity_at_a_workshop_where_children_make_colorful_soap_and_use_molds.jpg) |
| `maistas.jpg`    | Kgbo               | CC BY-SA 4.0 | [Food stalls in Kraków](https://commons.wikimedia.org/wiki/File:Food_stalls_in_Little_Market_Square_in_Krak%C3%B3w,_Poland,_2019,_01.jpg) |
| `humoras.jpg`    | Carlos Delgado     | CC BY-SA 3.0 | [Stand-up comedy stage](https://commons.wikimedia.org/wiki/File:Stand-up_comedy_-_Stage.jpg) |

`koncertas.jpg` paimta iš [Picsum](https://picsum.photos) (Unsplash licencija).

Viešos dalies viršaus nuotrauka `client/src/assets/hero.jpg` yra ta pati kaip `egle.jpg`, tik didesnė.
