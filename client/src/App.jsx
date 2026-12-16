import { useEffect, useState } from "react";
import { getCategories, getEvents, rateEvent, toQuery } from "./api.js";
import EventList from "./components/EventList.jsx";
import Filters from "./components/Filters.jsx";

const RATED_KEY = "ratedEvents";
const ADMIN_URL = import.meta.env.VITE_ADMIN_URL ?? "http://localhost:3000";

// Filtrai skaitomi iš adreso, todėl perkrovus puslapį ar pasidalijus nuoroda jie išlieka
function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return {
    categoryId: params.get("categoryId") ?? "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
  };
}

function readRatedIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(RATED_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [filters, setFilters] = useState(readFiltersFromUrl);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({});
  const [ratedIds, setRatedIds] = useState(readRatedIds);

  // Rodomas atsakymas priklauso dabartiniams filtrams, kitaip dar kraunama
  const isLoading = result.filters !== filters || result.attempt !== attempt;

  // Kategorijos įkeliamos iš naujo kartu su renginiais, kai paspaudžiama „Bandyti dar kartą“
  useEffect(() => {
    getCategories().then((loaded) => {
      setCategories(loaded);
      setCategoriesError(null);
    }, setCategoriesError);
  }, [attempt]);

  useEffect(() => {
    // Greitai keičiant filtrus senas atsakymas gali grįžti vėliau už naują
    let isCancelled = false;
    const save = (next) => {
      if (!isCancelled) setResult({ filters, attempt, ...next });
    };
    getEvents(filters).then(
      (events) => save({ events }),
      (error) => save({ error }),
    );
    return () => {
      isCancelled = true;
    };
  }, [filters, attempt]);

  useEffect(() => {
    const query = toQuery(filters);
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname,
    );
  }, [filters]);

  async function handleRate(id) {
    const { rating } = await rateEvent(id);
    setResult((current) => ({
      ...current,
      events: current.events.map((event) =>
        event.id === id ? { ...event, rating } : event,
      ),
    }));
    const nextRatedIds = [...ratedIds, id];
    setRatedIds(nextRatedIds);
    localStorage.setItem(RATED_KEY, JSON.stringify(nextRatedIds));
  }

  return (
    <>
      <header className="site-header">
        <div className="container site-bar">
          <a className="brand" href="/">
            Miesto renginiai
          </a>
          <a className="btn btn-primary" href={ADMIN_URL}>
            Skelbti renginį
          </a>
        </div>
        <div className="container intro">
          <h1>Renginių programa</h1>
          <p className="lead mb-0">
            Raskite renginius pagal kategoriją ir datą. Patikusį renginį
            įvertinkite žvaigždute.
          </p>
        </div>
      </header>

      <main className="container pb-5">
        <Filters
          categories={categories}
          categoriesError={categoriesError}
          filters={filters}
          onChange={setFilters}
        />

        <EventList
          events={result.events}
          error={result.error}
          isLoading={isLoading}
          onRetry={() => setAttempt((current) => current + 1)}
          ratedIds={ratedIds}
          onRate={handleRate}
        />
      </main>
    </>
  );
}
