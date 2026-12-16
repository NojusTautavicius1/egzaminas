import mysql from "mysql2/promise";

const { DB_HOST, DB_PORT = 3306, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

if (!DB_HOST || !DB_USER || !DB_NAME) {
  console.error("Faile .env užpildykite DB_HOST, DB_USER ir DB_NAME");
  process.exit(1);
}

export const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
});
