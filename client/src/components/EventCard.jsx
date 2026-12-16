import { useState } from "react";
import { formatDateParts, formatDateTime, formatRatings } from "../format.js";

export default function EventCard({ event, isRated, onRate }) {
  const [isRating, setIsRating] = useState(false);
  const [error, setError] = useState(null);
  const date = formatDateParts(event.startsAt);

  async function handleRate() {
    setIsRating(true);
    setError(null);
    try {
      await onRate(event.id);
    } catch (rateError) {
      setError(rateError.message);
    } finally {
      setIsRating(false);
    }
  }

  return (
    <li className="event">
      <time
        className="event-date"
        dateTime={event.startsAt}
        title={formatDateTime(event.startsAt)}
      >
        <span className="event-day">{date.day}</span>
        <span>{date.month}</span>
        <span>{date.time}</span>
      </time>

      <img
        className="event-image"
        src={event.imageUrl}
        alt=""
        width="400"
        height="250"
        loading="lazy"
      />

      <div className="event-info">
        <p className="event-category">{event.category}</p>
        <h3>{event.title}</h3>
        <p className="event-location">{event.location}</p>
        {error && (
          <p className="event-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="event-rating">
        <p className="rating-count" aria-live="polite">
          <span aria-hidden="true">{event.rating}</span>
          <span className="visually-hidden">{formatRatings(event.rating)}</span>
        </p>
        <button
          type="button"
          className="star-button"
          onClick={handleRate}
          disabled={isRated || isRating}
          aria-pressed={isRated}
          aria-label={
            isRated
              ? `Jau įvertinote „${event.title}“`
              : `Įvertinti „${event.title}“`
          }
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
          </svg>
        </button>
      </div>
    </li>
  );
}
