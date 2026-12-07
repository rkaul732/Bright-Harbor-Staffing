type ReportTimeOffPeriod = {
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
};

const FULL_DAY_HOURS = 8;
const MILLISECONDS_PER_DAY = 86_400_000;

function utcDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function minutesSinceMidnight(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function timeOffReportHours(request: ReportTimeOffPeriod) {
  if (request.start_time && request.end_time) {
    return Math.max(0, (minutesSinceMidnight(request.end_time) - minutesSinceMidnight(request.start_time)) / 60);
  }

  const days = Math.round((utcDate(request.end_date) - utcDate(request.start_date)) / MILLISECONDS_PER_DAY) + 1;
  return Math.max(days, 1) * FULL_DAY_HOURS;
}
