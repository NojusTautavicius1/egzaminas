import { formatMonth } from "../format.js";
import EventCard from "./EventCard.jsx";

// Renginiai jau surikiuoti pagal datą, todėl užtenka lyginti su paskutine grupe
function groupByMonth(events) {
  const groups = [];
  for (const event of events) {
    const month = formatMonth(event.startsAt);
    const last = groups.at(-1);
    if (last && last.month === month) {
      last.events.push(event);
    } else {
      groups.push({ month, events: [event] });
    }
  }
  return groups;
}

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

  // Keičiant filtrus senas sąrašas lieka pritemdytas, kad puslapis nešokinėtų
  return (
    <div className="event-list" aria-busy={isLoading}>
      {groupByMonth(events).map((group) => (
        <section key={group.month}>
          <h2 className="month-title">{group.month}</h2>
          <ul className="events">
            {group.events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isRated={ratedIds.includes(event.id)}
                onRate={onRate}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
