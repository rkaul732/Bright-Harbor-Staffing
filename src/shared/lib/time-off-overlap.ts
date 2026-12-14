import type { TimeOffRequest } from "@/shared/types/domain";

type TimeOffWindow = Pick<TimeOffRequest, "start_date" | "end_date" | "start_time" | "end_time">;
type ActiveTimeOffRequest = TimeOffWindow & Pick<TimeOffRequest, "status">;

export const DUPLICATE_TIME_OFF_MESSAGE =
  "You already have a pending or approved time off request for this date and time. Choose a different date or time, or rescind your existing request before submitting another.";

function minutesSinceMidnight(value: string) {
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
}

export function timeOffWindowsOverlap(first: TimeOffWindow, second: TimeOffWindow) {
  if (first.end_date < second.start_date || second.end_date < first.start_date) {
    return false;
  }

  if (!first.start_time || !first.end_time || !second.start_time || !second.end_time) {
    return true;
  }

  const firstStart = minutesSinceMidnight(first.start_time);
  const firstEnd = minutesSinceMidnight(first.end_time);
  const secondStart = minutesSinceMidnight(second.start_time);
  const secondEnd = minutesSinceMidnight(second.end_time);

  if (![firstStart, firstEnd, secondStart, secondEnd].every(Number.isFinite)) {
    return true;
  }

  return firstStart < secondEnd && secondStart < firstEnd;
}

export function findOverlappingActiveTimeOffRequest<T extends ActiveTimeOffRequest>(
  existingRequests: readonly T[],
  requestedWindow: TimeOffWindow
) {
  return existingRequests.find((request) =>
    (request.status === "pending_supervisor_approval" || request.status === "approved") &&
    timeOffWindowsOverlap(request, requestedWindow)
  );
}

export function timeOffRequestSelectionKey(programName: string, window: TimeOffWindow) {
  return JSON.stringify([
    programName,
    window.start_date,
    window.end_date,
    window.start_time ?? "",
    window.end_time ?? ""
  ]);
}
