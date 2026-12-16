import EventCard from "./EventCard.jsx";

export default function EventList({
  events,
  error,
  isLoading,
  onRetry,
  ratedIds,
  onRate,
}) {
  if (error && !isLoading) {
    return (
      <div className="alert alert-danger" role="alert">
        <p>{error.message}</p>
        <button
          type="button"
          className="btn btn-outline-danger"
          onClick={onRetry}
        >
          Bandyti dar kartą
        </button>
      </div>
    );
  }

  if (!events) return <p role="status">Kraunami renginiai…</p>;

  if (events.length === 0 && !isLoading) {
    return (
      <p role="status">
        Pagal pasirinktus filtrus renginių nerasta. Pakeiskite kategoriją arba
        datas.
      </p>
    );
  }

  return (
    <ul className="event-list" aria-busy={isLoading}>
      {events.map((event, i) => (
        <EventCard
          key={event.id}
          event={event}
          index={i}
          isRated={ratedIds.includes(event.id)}
          onRate={onRate}
        />
      ))}
    </ul>
  );
}
