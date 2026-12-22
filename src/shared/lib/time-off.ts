import { formatLongDate, formatTime } from "@/shared/lib/dates";
import type { TimeOffRequest, TimeOffType } from "@/shared/types/domain";

export const MIN_TIME_OFF_MINUTES = 30;
export const TIME_OFF_STEP_MINUTES = 15;
export const TIME_OFF_REQUEST_DATE_LIMIT_MESSAGE =
  "You can only submit time off requests within the upcoming six month period.";

const STANDARD_TIME_OFF_TYPES: readonly TimeOffType[] = ["vacation", "sick", "admin", "training", "personal"];
const OCEAN_ACADEMY_TIME_OFF_TYPES: readonly TimeOffType[] = ["sick", "admin", "training", "personal", "birthday"];

export function getAvailableTimeOffTypes(programName: string): readonly TimeOffType[] {
  return programName === "Ocean Academy" ? OCEAN_ACADEMY_TIME_OFF_TYPES : STANDARD_TIME_OFF_TYPES;
}

type TimeOffDetails = Pick<TimeOffRequest, "start_date" | "end_date" | "start_time" | "end_time">;

export function getTimeOffTypeLabel(type: TimeOffType | null | undefined) {
  if (type === "vacation") return "Vacation";
  if (type === "personal") return "Personal time";
  if (type === "birthday") return "Birthday";
  if (type === "sick") return "Sick time";
  if (type === "admin") return "Admin time";
  if (type === "training") return "Training";
  return "Time off";
}

export function formatTimeOffHours(request: Pick<TimeOffRequest, "start_time" | "end_time">) {
  return request.start_time && request.end_time
    ? `${formatTime(request.start_time)} – ${formatTime(request.end_time)}`
    : null;
}

export function formatTimeOffSchedule(request: TimeOffDetails) {
  const dates = request.start_date === request.end_date
    ? formatLongDate(request.start_date)
    : `${formatLongDate(request.start_date)} – ${formatLongDate(request.end_date)}`;
  const hours = formatTimeOffHours(request);
  return hours ? `${dates}, ${hours}` : dates;
}
