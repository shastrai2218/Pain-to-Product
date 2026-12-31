/**
 * Structured JSON logger for server-side routes and background jobs.
 * Never log secrets, passwords, tokens, or private user emails.
 */
type LogLevel = "info" | "warn" | "error";

export function logEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  };
  if (level === "error") console.error(JSON.stringify(entry));
  else if (level === "warn") console.warn(JSON.stringify(entry));
  else if (process.env.NODE_ENV !== "test") console.log(JSON.stringify(entry));
}
