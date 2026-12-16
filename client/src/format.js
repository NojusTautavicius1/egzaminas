const plural = new Intl.PluralRules("lt");
const RATINGS = {
  one: "įvertinimas",
  few: "įvertinimai",
  many: "įvertinimo",
  other: "įvertinimų",
};

export const formatRatings = (count) =>
  `${count} ${RATINGS[plural.select(count)]}`;

export const formatDateTime = (date) =>
  new Date(date).toLocaleString("lt-LT", {
    dateStyle: "long",
    timeStyle: "short",
  });

export const formatMonth = (date) =>
  new Date(date).toLocaleString("lt-LT", { month: "long", year: "numeric" });

export function formatDateParts(date) {
  const value = new Date(date);
  return {
    day: value.toLocaleString("lt-LT", { day: "numeric" }),
    month: value.toLocaleString("lt-LT", { month: "long" }),
    time: value.toLocaleString("lt-LT", { hour: "2-digit", minute: "2-digit" }),
  };
}
