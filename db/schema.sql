-- Miesto renginių duomenų bazės lentelės. Paleidimas: mysql -u root renginiai < db/schema.sql
-- Skriptas ištrina senas lenteles ir sukuria naujas, todėl visi duomenys dingsta.
-- Duomenų bazės pavadinimo čia nėra, kad tą pačią schemą naudotų ir testų bazė.

DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

-- Administratoriai ir renginius skelbiantys vartotojai. Rolė ir blokavimas saugomi čia,
-- kad serveris juos patikrintų kiekvienai užklausai. Slaptažodis saugomas tik kaip bcrypt maiša.
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  password_hash CHAR(60) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_lithuanian_ci;

-- Atskira lentelė, kad pavadinimas būtų vienoje vietoje (3NF) ir administratorius galėtų jas valdyti.
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_lithuanian_ci;

-- Renginys priklauso vienai kategorijai ir vienam vartotojui.
-- Kategorijos, kuri turi renginių, ištrinti negalima (RESTRICT).
-- Ištrynus vartotoją, jo renginiai ištrinami kartu (CASCADE), nes be autoriaus jų nėra kam valdyti.
CREATE TABLE events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  category_id INT NOT NULL,
  starts_at DATETIME NOT NULL,
  location VARCHAR(150) NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  status ENUM('pending', 'approved', 'blocked') NOT NULL DEFAULT 'pending',
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  -- Viešas sąrašas visada filtruoja pagal būseną ir rikiuoja pagal laiką
  INDEX idx_events_status_starts (status, starts_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_lithuanian_ci;

-- Viena eilutė = vienas žvaigždutės paspaudimas. Reitingas = eilučių skaičius (COUNT).
-- Ištrynus renginį, jo įvertinimai nebeturi prasmės, todėl ištrinami kartu (CASCADE).
CREATE TABLE ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_lithuanian_ci;
