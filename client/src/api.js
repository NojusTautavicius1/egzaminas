export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(method, path) {
  let response;
  try {
    response = await fetch(`/api${path}`, { method });
  } catch {
    throw new ApiError("Nepavyko susisiekti su serveriu", 0);
  }

  // Sustojus serveriui Vite proxy grąžina ne JSON
  const data = await response.json().catch(() => null);
  if (response.ok) return data;
  throw new ApiError(
    data?.message ?? "Serveris neatsako, pabandykite vėliau",
    response.status,
  );
}

// Į adresą dedami tik užpildyti filtrai: { categoryId: "2", from: "" } → "categoryId=2"
export function toQuery(filters) {
  const filled = Object.entries(filters).filter(([, value]) => value !== "");
  return new URLSearchParams(filled).toString();
}

export const getCategories = () => request("GET", "/categories");

export function getEvents(filters) {
  const query = toQuery(filters);
  return request("GET", query ? `/events?${query}` : "/events");
}

export const rateEvent = (id) => request("POST", `/events/${id}/rate`);
