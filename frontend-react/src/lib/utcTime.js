const pad = number => String(number).padStart(2, "0");

/** The server runs webhooks by UTC, and people think in their own time. Both are "17:30". */
export function toUtcTime(time) {
  const date = new Date();
  date.setHours(...time.split(":").map(Number), 0, 0);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function toLocalTime(time) {
  const date = new Date();
  date.setUTCHours(...time.split(":").slice(0, 2).map(Number), 0, 0);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
