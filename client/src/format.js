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
