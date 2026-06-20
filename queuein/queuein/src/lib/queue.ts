import type { QueueEntry, QueueType } from "./types";

/** Entries still actively waiting, oldest first. */
export function waitingEntries(entries: QueueEntry[]): QueueEntry[] {
  return entries
    .filter((e) => e.status === "waiting")
    .sort((a, b) => new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime());
}

/** How many people are currently being served (occupying a station). */
export function servingCount(entries: QueueEntry[]): number {
  return entries.filter((e) => e.status === "serving" || e.status === "called").length;
}

/** 1-indexed position of an entry within the waiting line. Returns 0 if not waiting. */
export function positionOf(entry: QueueEntry, entries: QueueEntry[]): number {
  if (entry.status !== "waiting") return 0;
  const waiting = waitingEntries(entries);
  const idx = waiting.findIndex((e) => e.id === entry.id);
  return idx === -1 ? 0 : idx + 1;
}

/** Rough estimated wait in minutes for a given position, given active stations. */
export function estimatedWaitMinutes(
  position: number,
  queueType: QueueType
): number {
  const activeStations = Math.max(1, queueType.active_stations);
  const peopleAhead = Math.max(0, position - 1);
  return Math.ceil((peopleAhead / activeStations) * queueType.avg_service_minutes);
}

export function stationsFree(entries: QueueEntry[], queueType: QueueType): number {
  return Math.max(0, queueType.active_stations - servingCount(entries));
}

export function generateClientToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
