const SUPPORTED_DATE_FORMATS = [
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "YYYY-MM-DD",
];

const SUPPORTED_LOCALES = ["en-IN", "en-US"];

export function formatDate(
  value,
  dateFormat = "DD/MM/YYYY",
  locale = "en-IN"
) {
  if (!value) return "—";

  // Keep date-only values in local time to avoid timezone shifts.
  let date;

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "—";

  const safeFormat = SUPPORTED_DATE_FORMATS.includes(dateFormat)
    ? dateFormat
    : "DD/MM/YYYY";

  const safeLocale = SUPPORTED_LOCALES.includes(locale)
    ? locale
    : "en-IN";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  switch (safeFormat) {
    case "MM/DD/YYYY":
      return `${month}/${day}/${year}`;

    case "YYYY-MM-DD":
      return `${year}-${month}-${day}`;

    default:
      return `${day}/${month}/${year}`;
  }
}

export function formatMonth(value, locale = "en-IN") {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  const safeLocale = SUPPORTED_LOCALES.includes(locale)
    ? locale
    : "en-IN";

  return date.toLocaleDateString(safeLocale, {
    month: "short",
  });
}