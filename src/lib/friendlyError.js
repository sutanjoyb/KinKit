export function toFriendlyError(
  err,
  fallback = "Something went wrong. Please try again.",
) {
  const code = err?.code || "";
  const raw = String(err?.message || "").toLowerCase();

  if (
    code === "23P01" ||
    raw.includes("overlapping") ||
    raw.includes("exclusion")
  ) {
    return "Those dates are already unavailable for this item.";
  }

  if (
    code === "42501" ||
    raw.includes("row-level security") ||
    raw.includes("permission denied")
  ) {
    return "You don't have permission to complete this action right now. Please refresh and try again.";
  }

  if (
    code === "22003" ||
    raw.includes("numeric field overflow") ||
    raw.includes("out of range")
  ) {
    return "One of the numbers entered is too large. Please check your values.";
  }

  if (raw.includes("network") || raw.includes("fetch")) {
    return "Connection issue. Check your internet and try again.";
  }

  return fallback;
}
