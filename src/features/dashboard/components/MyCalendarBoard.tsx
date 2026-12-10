"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  ListFilter,
  Send,
  X
} from "lucide-react";
import { PROGRAMS, getProgramLabel, getRelatedProgramNames } from "@/shared/lib/constants";
import { ProgramSelectOptions } from "@/shared/components/ProgramSelectOptions";
import {
  addMonths,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  formatTimeRange,
  getMonthMatrix,
  parseLocalDate,
  todayISO,
  toISODate
} from "@/shared/lib/dates";
import { cn } from "@/shared/lib/cn";
import { formatTimeOffHours } from "@/shared/lib/time-off";
import { EmptyState } from "@/shared/components/EmptyState";
import { ShiftCard } from "@/shared/components/ShiftCard";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { RequestShiftForm } from "@/features/shifts/components/ShiftActionForms";
import type {
  CalendarMode,
  CalendarTimeOffEntry,
  ProgramName,
  RequestStatus,
  ShiftPost
} from "@/shared/types/domain";

export type MyCalendarEvent = {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  program_name: ProgramName;
  kind: "scheduled_shift" | "posted_shift" | "pickup_request" | "time_off" | "team_time_off" | "blackout";
  status?: RequestStatus;
  shift?: ShiftPost;
  note?: string | null;
  timeRange?: string | null;
};

function getEventDates(event: MyCalendarEvent) {
  if (!event.endDate || event.endDate === event.date) {
    return [event.date];
  }

  const dates: string[] = [];
  const cursor = parseLocalDate(event.date);
  const end = parseLocalDate(event.endDate);

  while (cursor <= end) {
    dates.push(toISODate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

function getKindLabel(kind: MyCalendarEvent["kind"]) {
  if (kind === "scheduled_shift") return "Picked up shift";
  if (kind === "posted_shift") return "Posted shift";
  if (kind === "pickup_request") return "Pickup request";
  if (kind === "team_time_off") return "Approved time off";
  if (kind === "blackout") return "Blackout date";
  return "Time off";
}

function getEventTime(event: MyCalendarEvent) {
  return event.shift ? formatTimeRange(event.shift) : event.timeRange ?? null;
}

export function MyCalendarBoard({
  events,
  programNames,
  teamProgramNames = programNames,
  approvedTimeOff = [],
  availableShifts = [],
  showShiftTools = false,
  onRequestTimeOff,
  onPostShift
}: {
  events: MyCalendarEvent[];
  programNames: ProgramName[];
  teamProgramNames?: ProgramName[];
  approvedTimeOff?: CalendarTimeOffEntry[];
  availableShifts?: ShiftPost[];
  showShiftTools?: boolean;
  onRequestTimeOff?: (startDate: string, programName?: ProgramName) => void;
  onPostShift?: () => void;
}) {
  const [mode, setMode] = useState<CalendarMode>("month");
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [program, setProgram] = useState<ProgramName | "all">("all");
  const [showOpenShifts, setShowOpenShifts] = useState(false);
  const [timeOffView, setTimeOffView] = useState<"team" | "supervisors">("team");
  const [selectedEvent, setSelectedEvent] = useState<MyCalendarEvent | null>(null);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  const visibleProgramNames = programNames.length ? programNames : PROGRAMS;
  const teamPrograms = new Set(teamProgramNames.flatMap(getRelatedProgramNames));
  const approvedEvents: MyCalendarEvent[] = approvedTimeOff
    .filter((request) => timeOffView === "supervisors"
      ? request.isSupervisor
      : teamPrograms.has(request.program_name) && (
          program === "all" || getRelatedProgramNames(program).includes(request.program_name)
        ))
    .map((request) => ({
      id: `approved-time-off-${request.id}`,
      title: request.isAnonymous
        ? request.isSupervisor ? "Supervisor time off" : "Approved team time off"
        : `${request.employee_name} off`,
      date: request.start_date,
      endDate: request.end_date,
      program_name: request.program_name,
      kind: "team_time_off",
      status: "approved",
      timeRange: formatTimeOffHours(request)
    }));
  const approvedIds = new Set(approvedEvents.map((event) => event.id.replace("approved-time-off-", "time-off-")));
  const filteredEvents = useMemo(() => {
    return events.filter((event) =>
      program === "all" || getRelatedProgramNames(program).includes(event.program_name)
    );
  }, [events, program]);
  const filteredOpenShifts = useMemo(() => {
    return availableShifts.filter(
      (shift) => program === "all" || getRelatedProgramNames(program).includes(shift.program_name)
    );
  }, [availableShifts, program]);
  const calendarEvents = showOpenShifts ? [] : timeOffView === "supervisors"
    ? approvedEvents
    : [...filteredEvents.filter((event) => !approvedIds.has(event.id)), ...approvedEvents];

  const days = getMonthMatrix(monthDate);

  function getEventsForDate(iso: string) {
    return calendarEvents
      .filter((event) => getEventDates(event).includes(iso))
      .sort((first, second) => {
        const priority = (event: MyCalendarEvent) =>
          event.kind === "blackout" ? 0 : event.kind === "team_time_off" ? 1 : event.kind === "time_off" ? 2 : 3;
        return priority(first) - priority(second);
      });
  }

  function getOpenShiftsForDate(iso: string) {
    return filteredOpenShifts.filter((shift) => shift.shift_date === iso);
  }

  const dayEvents = getEventsForDate(selectedDate);
  const selectedOpenShifts = getOpenShiftsForDate(selectedDate);

  return (
    <section id="my-calendar" className="panel scroll-mt-24 overflow-hidden">
      <div className="border-b border-harbor-ocean/10 bg-white px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="label">My Calendar</p>
            <h2 className="mt-1 text-xl font-medium text-harbor-midnight">
              {formatMonthYear(monthDate)}
            </h2>
            <p className="mt-1 text-xs text-harbor-midnight/60">Other staff&apos;s approved time off is shown without names.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {onRequestTimeOff ? (
              <button type="button" onClick={() => onRequestTimeOff(selectedDate, program === "all" ? undefined : program)} className="word-button">
                Request Time Off
              </button>
            ) : null}
            {showShiftTools ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowOpenShifts((current) => !current);
                    setMode("month");
                  }}
                  aria-pressed={showOpenShifts}
                  className={showOpenShifts ? "word-button font-semibold" : "word-button"}
                >
                  Pick Up Shift
                  {filteredOpenShifts.length > 0 ? (
                    <span className="text-xs text-harbor-ocean/70">
                      ({filteredOpenShifts.length})
                    </span>
                  ) : null}
                </button>
                {onPostShift ? (
                  <button type="button" onClick={onPostShift} className="word-button">
                    Post Shift
                  </button>
                ) : null}
              </>
            ) : null}
            <label className="relative inline-flex items-center gap-1.5 rounded-full border border-harbor-ocean/10 bg-white px-2.5 py-1 text-sm font-medium text-harbor-ocean shadow-line">
              <span>View</span>
              <select
                value={timeOffView}
                onChange={(event) => {
                  setTimeOffView(event.target.value as "team" | "supervisors");
                  setShowOpenShifts(false);
                }}
                className="appearance-none bg-transparent pr-4 text-sm font-medium text-harbor-midnight outline-none"
                aria-label="View approved time off"
              >
                <option value="team">My Team</option>
                <option value="supervisors">Supervisors</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-harbor-ocean" aria-hidden="true" />
            </label>
            <label className="relative inline-flex items-center gap-1.5 rounded-full border border-harbor-ocean/10 bg-white px-2.5 py-1 text-[12px] font-medium text-harbor-ocean shadow-line">
              <span>Calendar View</span>
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as CalendarMode)}
                className="appearance-none bg-transparent pr-4 text-[12px] font-medium text-harbor-midnight outline-none"
                aria-label="Calendar View"
              >
                <option value="month">Month</option>
                <option value="day">Day</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-harbor-ocean" aria-hidden="true" />
            </label>
            <button
              type="button"
              onClick={() => setMonthDate((date) => addMonths(date, -1))}
              className="ghost-button px-1.5 py-1.5"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMonthDate((date) => addMonths(date, 1))}
              className="ghost-button px-1.5 py-1.5"
              aria-label="Next month"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {timeOffView === "team" ? <label className="mt-4 flex items-center gap-2 rounded-lg border border-harbor-ocean/10 bg-harbor-mist px-3 py-2 sm:max-w-xs">
          <ListFilter className="h-4 w-4 text-harbor-ocean" aria-hidden="true" />
          <select
            value={program}
            onChange={(event) => setProgram(event.target.value as ProgramName | "all")}
            className="w-full bg-transparent text-sm text-harbor-midnight outline-none"
          >
            <option value="all">All my programs</option>
            <ProgramSelectOptions allowedProgramNames={visibleProgramNames} />
          </select>
        </label> : null}
      </div>

      {mode === "month" ? (
        <div className="p-1.5 sm:p-3">
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-harbor-ocean/10 bg-harbor-ocean/10">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="bg-harbor-mist px-1.5 py-1.5 text-center text-xs text-harbor-ocean"
              >
                {day}
              </div>
            ))}
            {days.map((day) => {
              const dateEvents = getEventsForDate(day.iso);
              const dateOpenShifts = getOpenShiftsForDate(day.iso);

              return (
                <div
                  key={day.iso}
                  className={cn(
                    "relative flex aspect-square min-h-0 min-w-0 flex-col items-start justify-start overflow-hidden bg-white p-1.5 text-left sm:p-2",
                    !day.isCurrentMonth && "bg-white/60 text-harbor-midnight/40",
                    selectedDate === day.iso && "ring-2 ring-inset ring-harbor-sky",
                    day.isToday && "bg-harbor-lemon/30"
                  )}
                >
                  <button
                    type="button"
                    aria-label={onRequestTimeOff && !showOpenShifts ? `Request time off for ${formatLongDate(day.iso)}` : `View ${formatLongDate(day.iso)}`}
                    onClick={() => {
                      setSelectedDate(day.iso);
                      if (onRequestTimeOff && !showOpenShifts) {
                        onRequestTimeOff(day.iso, program === "all" ? undefined : program);
                      } else {
                        setMode("day");
                      }
                    }}
                    className="absolute inset-0 z-0 hover:bg-harbor-mist/60"
                  />
                  <span className="pointer-events-none relative z-10 self-start text-xs font-medium leading-none">{day.date.getDate()}</span>
                  <div className="pointer-events-none relative z-10 mt-2 w-full min-w-0 space-y-1 overflow-hidden">
                    {dateEvents.slice(0, 2).map((event) => (
                      <button
                        type="button"
                        key={`${event.id}-${day.iso}`}
                        onClick={() => setSelectedEvent(event)}
                        aria-label={`View details for ${event.title} on ${formatLongDate(day.iso)}`}
                        className={cn(
                          "pointer-events-auto block max-w-full truncate rounded-md px-2 py-1 text-left text-[11px] text-harbor-midnight hover:ring-2 hover:ring-harbor-ocean/30",
                          event.kind === "time_off"
                            ? "bg-harbor-lemon/75"
                            : event.kind === "blackout"
                              ? "bg-red-100 text-red-900"
                            : event.kind === "team_time_off"
                              ? "bg-orange-100 text-orange-900"
                              : event.kind === "pickup_request"
                                ? "bg-harbor-sky/20"
                                : "bg-harbor-mist"
                        )}
                      >
                        {getProgramLabel(event.program_name)}: {event.kind === "team_time_off" || event.kind === "time_off" ? event.title : getKindLabel(event.kind)}{event.timeRange ? ` · ${event.timeRange}` : ""}
                      </button>
                    ))}
                    {showOpenShifts && dateOpenShifts.length > 0 ? (
                      <span className="block max-w-full truncate rounded-md bg-harbor-sky/15 px-2 py-1 text-[11px] text-harbor-midnight">
                        {dateOpenShifts.length} open shift
                        {dateOpenShifts.length === 1 ? "" : "s"}
                      </span>
                    ) : null}
                    {dateEvents.length > 2 ? (
                      <button
                        type="button"
                        onClick={() => setExpandedDate(day.iso)}
                        aria-label={`View all ${dateEvents.length} calendar items for ${formatLongDate(day.iso)}`}
                        className="pointer-events-auto flex items-center gap-1 text-left text-[11px] font-medium text-harbor-ocean hover:underline"
                      >
                        <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        {dateEvents.length - 2} more
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-3 sm:p-4">
          <label className="mb-4 block sm:max-w-xs">
            <span className="label">Selected day</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="field mt-1.5"
            />
          </label>

          <div className="mb-4 flex items-center gap-2 text-harbor-ocean">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <p className="text-sm">{formatLongDate(selectedDate)}</p>
          </div>

          {showOpenShifts ? (
            <div className="rounded-lg border border-harbor-sky/20 bg-harbor-mist/70 p-4 text-sm leading-6 text-harbor-midnight/65">
              Showing available pickup shifts only. Select a date to review the shifts available for that day.
            </div>
          ) : dayEvents.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {dayEvents.map((event) => (
                <button
                  type="button"
                  key={event.id}
                  onClick={() => setSelectedEvent(event)}
                  className={cn(
                    "rounded-lg border p-4 text-left shadow-line hover:ring-2 hover:ring-harbor-ocean/20",
                    event.kind === "blackout" ? "border-red-200 bg-red-50" : event.kind === "team_time_off" ? "border-orange-200 bg-orange-50" : "border-harbor-ocean/10 bg-white"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="label">{getProgramLabel(event.program_name)}</p>
                      <h3 className="mt-1 text-base font-medium text-harbor-midnight">
                        {event.title}
                      </h3>
                      <p className="mt-1 text-sm text-harbor-midnight/60">
                        {getKindLabel(event.kind)}
                        {getEventTime(event) ? ` - ${getEventTime(event)}` : ""}
                      </p>
                    </div>
                    {event.status ? <StatusBadge value={event.status} /> : null}
                  </div>
                  {event.note ? (
                    <p className="mt-3 text-sm leading-6 text-harbor-midnight/65">
                      {event.note}
                    </p>
                  ) : null}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-harbor-ocean/20 bg-white/70 p-4 text-center">
              <p className="text-sm text-harbor-midnight/60">
                No calendar items for this day. Try another date or program.
              </p>
            </div>
          )}

          <div className="mt-4 text-xs text-harbor-midnight/50">
            {showOpenShifts ? (
              <>
                Showing {selectedOpenShifts.length} available shift
                {selectedOpenShifts.length === 1 ? "" : "s"} for {formatShortDate(selectedDate)}.
              </>
            ) : (
              <>
                Showing {dayEvents.length} item{dayEvents.length === 1 ? "" : "s"} for{" "}
                {formatShortDate(selectedDate)}.
              </>
            )}
          </div>
        </div>
      )}

      {showOpenShifts ? (
        <OpenShiftsPanel shifts={selectedOpenShifts} selectedDate={selectedDate} />
      ) : null}
      {selectedEvent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="calendar-event-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <p className="label">{getKindLabel(selectedEvent.kind)}</p>
            <h3 id="calendar-event-title" className="mt-1 text-xl font-semibold text-harbor-midnight">{selectedEvent.title}</h3>
            <dl className="mt-4 space-y-2 text-sm text-harbor-midnight">
              <div><dt className="font-semibold">Program</dt><dd>{getProgramLabel(selectedEvent.program_name)}</dd></div>
              <div><dt className="font-semibold">Date{selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date ? "s" : ""}</dt><dd>{formatLongDate(selectedEvent.date)}{selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date ? ` – ${formatLongDate(selectedEvent.endDate)}` : ""}</dd></div>
              {getEventTime(selectedEvent) ? <div><dt className="font-semibold">Time</dt><dd>{getEventTime(selectedEvent)}</dd></div> : null}
              {selectedEvent.status ? <div><dt className="font-semibold">Status</dt><dd className="capitalize">{selectedEvent.status.replaceAll("_", " ")}</dd></div> : null}
              {selectedEvent.note ? <div><dt className="font-semibold">Notes</dt><dd>{selectedEvent.note}</dd></div> : null}
            </dl>
            <button type="button" className="primary-button mt-5 w-full" onClick={() => setSelectedEvent(null)}>Close</button>
          </div>
        </div>
      ) : null}
      {expandedDate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpandedDate(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="my-calendar-day-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Calendar items</p>
                <h3 id="my-calendar-day-title" className="mt-1 text-xl font-semibold text-harbor-midnight">{formatLongDate(expandedDate)}</h3>
              </div>
              <button type="button" onClick={() => setExpandedDate(null)} className="ghost-button p-2" aria-label="Close calendar items"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            <ul className="mt-4 space-y-2">
              {getEventsForDate(expandedDate).map((event) => (
                <li key={event.id}>
                  <button type="button" onClick={() => { setExpandedDate(null); setSelectedEvent(event); }} className="w-full rounded-lg border border-harbor-ocean/15 px-3 py-2 text-left text-sm hover:bg-harbor-mist">
                    <span className="block font-medium text-harbor-midnight">{event.title}</span>
                    <span className="block text-xs text-harbor-midnight/60">{getProgramLabel(event.program_name)} · {getKindLabel(event.kind)}{getEventTime(event) ? ` · ${getEventTime(event)}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </section>
  );
}

function OpenShiftsPanel({
  shifts,
  selectedDate
}: {
  shifts: ShiftPost[];
  selectedDate: string;
}) {
  return (
    <div id="open-shifts" className="border-t border-harbor-ocean/10 bg-harbor-mist/50 p-4 sm:p-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">Open Shifts</p>
          <h3 className="mt-1 text-lg font-medium text-harbor-midnight">
            Available for {formatLongDate(selectedDate)}
          </h3>
        </div>
        <p className="text-sm text-harbor-midnight/60">
          {shifts.length} shift{shifts.length === 1 ? "" : "s"} available
        </p>
      </div>

      <div className="mt-4">
        {shifts.length > 0 ? (
          <div className="grid gap-3 xl:grid-cols-2">
            {shifts.map((shift) => (
              <ShiftCard key={shift.id} shift={shift}>
                <RequestShiftForm shift={shift} />
              </ShiftCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Send}
            title="No open shifts for this date"
            body="Choose another date or program to view available shifts."
          />
        )}
      </div>
    </div>
  );
}
