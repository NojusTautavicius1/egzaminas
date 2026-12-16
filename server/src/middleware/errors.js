export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, "Toks puslapis nerastas"));
}

function toHttpError(err) {
  if (err instanceof HttpError) return err;
  if (err.type === "entity.parse.failed") {
    return new HttpError(400, "Neteisingas JSON");
  }
  // Kitos Express klaidos dėl užklausos, pvz., per didelis kūnas (413)
  if (err.status >= 400 && err.status < 500) {
    return new HttpError(err.status, "Užklausos apdoroti nepavyko");
  }
  return null;
}

// Express klaidų tvarkytoją atpažįsta iš keturių parametrų
export function errorHandler(err, req, res, _next) {
  let httpError = toHttpError(err);
  if (!httpError) {
    console.error(err);
    httpError = new HttpError(500, "Serverio klaida");
  }

  const { status, message, errors } = httpError;
  res.status(status);
  if (req.originalUrl.startsWith("/api/")) return res.json({ message, errors });
  res.render("error", { status, message });
}
