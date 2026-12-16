import { HttpError } from "./errors.js";

// Naudojama su router.param("id", checkId): visi :id maršrutai gauna tik teigiamą sveikąjį skaičių
export function checkId(req, res, next, id) {
  if (!/^[1-9]\d*$/.test(id)) throw new HttpError(400, "Neteisingas ID");
  next();
}
