import app from "./app.js";

const { PORT = 3000, SESSION_SECRET } = process.env;

if (!SESSION_SECRET) {
  console.error("Faile .env užpildykite SESSION_SECRET");
  process.exit(1);
}

app.listen(PORT, () =>
  console.log(`Serveris veikia: http://localhost:${PORT}`),
);
