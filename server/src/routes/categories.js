import { Router } from "express";
import { pool } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { checkId } from "../middleware/id.js";

const router = Router();
router.param("id", checkId);

async function renderCategories(
  res,
  { name = "", nameError, deleteError, status = 200 } = {},
) {
  const [categories] = await pool.query(
    `SELECT c.id, c.name, COUNT(e.id) AS event_count
     FROM categories c LEFT JOIN events e ON e.category_id = c.id
     GROUP BY c.id, c.name
     ORDER BY c.name`,
  );
  res
    .status(status)
    .render("categories", { categories, name, nameError, deleteError });
}

router.get("/", (req, res) => renderCategories(res));

router.post("/", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  if (name.length < 2 || name.length > 100) {
    const nameError = "Pavadinimas turi būti nuo 2 iki 100 simbolių";
    return renderCategories(res, { name, nameError, status: 400 });
  }

  try {
    await pool.execute("INSERT INTO categories (name) VALUES (?)", [name]);
  } catch (err) {
    if (err.code !== "ER_DUP_ENTRY") throw err;
    return renderCategories(res, {
      name,
      nameError: "Tokia kategorija jau yra",
      status: 409,
    });
  }
  req.session.flash = `Kategorija „${name}“ pridėta`;
  res.redirect("/admin/categories");
});

router.post("/:id/delete", async (req, res) => {
  let result;
  try {
    [result] = await pool.execute("DELETE FROM categories WHERE id = ?", [
      req.params.id,
    ]);
  } catch (err) {
    // Išorinis raktas (ON DELETE RESTRICT) neleidžia ištrinti kategorijos, kuri turi renginių
    if (err.code !== "ER_ROW_IS_REFERENCED_2") throw err;
    const deleteError =
      "Šios kategorijos ištrinti negalima, nes ji turi renginių";
    return renderCategories(res, { deleteError, status: 409 });
  }
  if (result.affectedRows === 0) throw new HttpError(404, "Kategorija nerasta");

  req.session.flash = "Kategorija ištrinta";
  res.redirect("/admin/categories");
});

export default router;
