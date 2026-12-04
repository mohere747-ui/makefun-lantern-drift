// The log: a capped list of dated entries, newest first. The map sidebar and the flight
// screen read the same list, so what you found in a system is waiting for you when you
// jump back to the chart.
export function createLog(limit = 80) {
  const entries = [];
  return {
    entries,
    add(day, kind, text) {
      entries.unshift({ day, kind, text });
      if (entries.length > limit) entries.length = limit;
      return entries[0];
    },
    recent(count = 6) {
      return entries.slice(0, count);
    },
    has(kind) {
      return entries.some((entry) => entry.kind === kind);
    },
  };
}