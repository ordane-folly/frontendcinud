/**
 * Format a duration in minutes into a human-friendly label:
 * - < 60 min -> "30 min"
 * - >= 60 min -> "01h 22"
 */
export function formatMinutesDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total < 60) {
    return `${total} min`;
  }
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}`;
}
