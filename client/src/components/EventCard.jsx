import { useState } from "react";
import { formatDateTime, formatRatings } from "../format.js";

export default function EventCard({ event, index = 0, isRated, onRate }) {
  const [isRating, setIsRating] = useState(false);
  const [error, setError] = useState(null);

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
    <li className="event-card glass" style={{ "--i": Math.min(index, 5) }}>
      <img
        src={event.imageUrl}
        alt=""
        width="400"
        height="250"
        loading="lazy"
      />

      <div className="event-info">
        <h2>{event.title}</h2>
        <p className="text-body-secondary mb-1">{event.category}</p>
        <p className="mb-1">
          <time dateTime={event.startsAt}>
            {formatDateTime(event.startsAt)}
          </time>
        </p>
        <p className="mb-0">{event.location}</p>
        {error && (
          <p className="text-danger small mb-0" role="alert">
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
          className={`star-button${isRated ? " is-rated" : ""}`}
          onClick={handleRate}
          disabled={isRated || isRating}
          aria-label={
            isRated
              ? `Jau įvertinote „${event.title}"`
              : `Įvertinti „${event.title}"`
          }
        >
          ★
        </button>
      </div>
    </li>
  );
}
