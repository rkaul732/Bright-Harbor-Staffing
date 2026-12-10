"use client";

import { useMemo, useState } from "react";
import { CalendarDays, CalendarPlus, ChevronDown, ChevronLeft, ChevronRight, ListFilter, X } from "lucide-react";
import { getProgramLabel, getRelatedProgramNames, LOCATIONS } from "@/shared/lib/constants";
import {
  addMonths,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  getMonthMatrix,
  parseLocalDate,
  todayISO,
  toISODate
} from "@/shared/lib/dates";
import { cn } from "@/shared/lib/cn";
import { ShiftCard } from "@/shared/components/ShiftCard";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { getCodeRedDayStaffing } from "@/shared/lib/shift-templates";
import { datesInRange } from "@/shared/lib/team-time-off";
import { formatTimeOffHours } from "@/shared/lib/time-off";
import type {
  CalendarMode,
  CalendarTimeOffEntry,
  LocationName,
  OceanAcademyBlackout,
  ProgramName,
  ShiftPost
} from "@/shared/types/domain";

type CalendarViewMode = CalendarMode | "by-name";

function getTimeOffDates(request: CalendarTimeOffEntry) {
  const dates: string[] = [];
  const cursor = parseLocalDate(request.start_date);
  const end = parseLocalDate(request.end_date);

  while (cursor <= end) {
    dates.push(toISODate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

const approvedTimeOffClass = "border-green-200 bg-green-50 text-green-800";
const pendingTimeOffClass = "border-orange-200 bg-orange-50 text-orange-800";

function timeOffClass(request: CalendarTimeOffEntry) {
  return request.status === "approved" ? approvedTimeOffClass : pendingTimeOffClass;
}

function timeOffStatusLabel(request: CalendarTimeOffEntry) {
  return request.status === "approved" ? "Approved" : "Pending";
}

function getShiftStaffingClass(shift: ShiftPost) {
  if (shift.status === "cancelled") {
    return "border-harbor-midnight/20 bg-harbor-mist text-harbor-midnight/60";
  }

  if (shift.filled_openings >= shift.openings) {
    return "border-[#9bd8b2] bg-[#e7f7ed] text-[#13653b]";
  }

  if (shift.filled_openings > 0) {
    return "border-[#f5c27c] bg-[#fff0dc] text-[#9a5a10]";
  }

  return "border-[#f2a3a3] bg-[#fde8e8] text-[#9b1c1c]";
}

function getNeedsCount(shifts: ShiftPost[]) {
  return shifts.filter(
    (shift) => shift.status !== "cancelled" && shift.filled_openings < shift.openings
  ).length;
}

export function CalendarBoard({
  title,
  shifts,
  emptyLabel = "No shifts for this date.",
  actions,
  timeOffRequests = [],
  teamProgramNames = [],
  showTimeOffView = false,
  allowAllAgencyView = false,
  showPendingTimeOff = false,
  showTimeOffFilters = false,
  initialTimeOffView = "team",
  blackouts = [],
  showByNameView = false,
  initialMode = "month",
  headerAction,
  onRequestTimeOff,
  compact = false,
  codeRedStaffing = false
}: {
  title: string;
  shifts: ShiftPost[];
  emptyLabel?: string;
  actions?: (shift: ShiftPost) => React.ReactNode;
  timeOffRequests?: CalendarTimeOffEntry[];
  teamProgramNames?: ProgramName[];
  showTimeOffView?: boolean;
  allowAllAgencyView?: boolean;
  showPendingTimeOff?: boolean;
  showTimeOffFilters?: boolean;
  initialTimeOffView?: "team" | "supervisors" | "all-agency";
  blackouts?: OceanAcademyBlackout[];
  showByNameView?: boolean;
  initialMode?: CalendarViewMode;
  headerAction?: React.ReactNode;
  onRequestTimeOff?: (startDate: string) => void;
  compact?: boolean;
  codeRedStaffing?: boolean;
}) {
  const [mode, setMode] = useState<CalendarViewMode>(() =>
    initialMode === "by-name" && !showByNameView ? "month" : initialMode
  );
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [location, setLocation] = useState<LocationName | "all">("all");
  const [timeOffView, setTimeOffView] = useState<"team" | "supervisors" | "all-agency" | "program">(initialTimeOffView);
  const [nameFilter, setNameFilter] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<ProgramName | null>(null);
  const [programSearch, setProgramSearch] = useState("");
  const [showProgramPicker, setShowProgramPicker] = useState(false);
  const [selectedTimeOff, setSelectedTimeOff] = useState<CalendarTimeOffEntry | null>(null);
  const [expandedTimeOffDate, setExpandedTimeOffDate] = useState<string | null>(null);

  const filteredShifts = useMemo(() => {
    if (timeOffView === "team" || !showTimeOffView) {
      return shifts.filter((shift) => location === "all" || shift.location_name === location);
    }
    if (timeOffView === "program" && selectedProgram) {
      const selectedPrograms = new Set(getRelatedProgramNames(selectedProgram));
      return shifts.filter((shift) =>
        selectedPrograms.has(shift.program_name) && (location === "all" || shift.location_name === location)
      );
    }
    return [];
  }, [location, selectedProgram, shifts, showTimeOffView, timeOffView]);

  const teamPrograms = new Set(teamProgramNames.flatMap(getRelatedProgramNames));
  const calendarProgramOptions = [...new Set([...teamProgramNames, ...timeOffRequests.map((request) => request.program_name)])]
    .sort((first, second) => getProgramLabel(first).localeCompare(getProgramLabel(second)));
  const matchingProgramOptions = calendarProgramOptions.filter((programName) =>
    getProgramLabel(programName).toLowerCase().includes(programSearch.trim().toLowerCase())
  );
  const normalizedNameFilter = nameFilter.trim().toLowerCase();
  const visibleTimeOffRequests = timeOffRequests.filter((request) =>
    (request.status === "approved" || showPendingTimeOff && request.status === "pending_supervisor_approval") && (
      !showTimeOffView || timeOffView === "all-agency" && allowAllAgencyView ||
      timeOffView === "supervisors" && request.isSupervisor ||
      timeOffView === "team" && teamPrograms.has(request.program_name) ||
      timeOffView === "program" && selectedProgram !== null &&
        getRelatedProgramNames(selectedProgram).includes(request.program_name)
    ) && (!showTimeOffFilters || (
      request.employee_name.toLowerCase().includes(normalizedNameFilter)
    ))
  );
  const visibleBlackouts = useMemo(
    () => timeOffView === "team" || !showTimeOffView ||
      (timeOffView === "program" && selectedProgram === "Ocean Academy") ? blackouts : [],
    [blackouts, selectedProgram, showTimeOffView, timeOffView]
  );

  const timeOffByDate = useMemo(() => {
    const byDate = new Map<string, CalendarTimeOffEntry[]>();
    visibleTimeOffRequests.forEach((request) => {
      getTimeOffDates(request).forEach((date) => {
        const requests = byDate.get(date) ?? [];
        requests.push(request);
        byDate.set(date, requests);
      });
    });

    byDate.forEach((requests, date) => {
      byDate.set(
        date,
        [...requests].sort((first, second) =>
          first.employee_name.localeCompare(second.employee_name)
        )
      );
    });

    return byDate;
  }, [visibleTimeOffRequests]);

  const dayShifts = filteredShifts.filter((shift) => shift.shift_date === selectedDate);
  const dayTimeOff = timeOffByDate.get(selectedDate) ?? [];
  const blackoutByDate = useMemo(() => {
    const byDate = new Map<string, OceanAcademyBlackout[]>();
    visibleBlackouts.forEach((blackout) => datesInRange(blackout.start_date, blackout.end_date).forEach((date) => {
      byDate.set(date, [...(byDate.get(date) ?? []), blackout]);
    }));
    return byDate;
  }, [visibleBlackouts]);
  const dayBlackouts = blackoutByDate.get(selectedDate) ?? [];
  const days = getMonthMatrix(monthDate);

  function getShiftsForDate(iso: string) {
    return filteredShifts.filter((shift) => shift.shift_date === iso);
  }

  function selectCalendarDate(iso: string) {
    setSelectedDate(iso);
    if (onRequestTimeOff) {
      onRequestTimeOff(iso);
    } else {
      setMode("day");
    }
  }

  function viewCalendarDate(iso: string) {
    setSelectedDate(iso);
    setMode("day");
  }

  function renderCalendarChrome() {
    return (
      <div className={cn("border-b border-harbor-ocean/10 bg-white", compact ? "px-3 py-3" : "px-4 py-4 sm:px-5")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="label">{title}</p>
            <h2 className={cn("mt-1 font-medium text-harbor-midnight", compact ? "text-lg" : "text-xl")}>
              {formatMonthYear(monthDate)}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {headerAction}
            {showTimeOffView ? (
              <label className="relative inline-flex items-center gap-1.5 rounded-full border border-harbor-ocean/10 bg-white px-2.5 py-1 text-sm font-medium text-harbor-ocean shadow-line">
                <span>View</span>
                <select
                  value={timeOffView}
                  onChange={(event) => {
                    if (event.target.value === "program") {
                      setProgramSearch("");
                      setShowProgramPicker(true);
                    } else {
                      setTimeOffView(event.target.value as "team" | "supervisors" | "all-agency");
                    }
                  }}
                  className="appearance-none bg-transparent pr-4 text-sm font-medium text-harbor-midnight outline-none"
                  aria-label="View time off"
                >
                  <option value="team">My Team</option>
                  <option value="supervisors">Supervisors</option>
                  {allowAllAgencyView ? <option value="all-agency">All Agency</option> : null}
                  {showTimeOffFilters ? <option value="program">{selectedProgram ? `Program: ${getProgramLabel(selectedProgram)}` : "All programs"}</option> : null}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-harbor-ocean" aria-hidden="true" />
              </label>
            ) : null}
            {showTimeOffFilters && timeOffView === "program" ? (
              <button type="button" onClick={() => { setProgramSearch(""); setShowProgramPicker(true); }} className="word-button">
                Change program
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setMode("month")}
              className={mode === "month" ? "word-button font-semibold" : "word-button"}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setMode("day")}
              className={mode === "day" ? "word-button font-semibold" : "word-button"}
            >
              Day
            </button>
            {showByNameView ? (
              <button
                type="button"
                onClick={() => setMode("by-name")}
                className={mode === "by-name" ? "word-button font-semibold" : "word-button"}
              >
                By Name
              </button>
            ) : null}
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
        {showTimeOffFilters ? (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-harbor-ocean/10 pt-3">
            <label className="w-full sm:max-w-sm">
              <span className="sr-only">Filter calendar by name</span>
              <input
                type="search"
                value={nameFilter}
                onChange={(event) => setNameFilter(event.target.value)}
                className="field"
                placeholder="Filter calendar by name"
              />
            </label>
          </div>
        ) : null}

        {mode !== "by-name" && !codeRedStaffing && (!showTimeOffView || timeOffView === "team" || timeOffView === "program") ? (
          <label className={cn("flex items-center gap-2 rounded-lg border border-harbor-ocean/10 bg-harbor-mist px-3 py-2 sm:max-w-xs", compact ? "mt-2" : "mt-4")}>
            <ListFilter className="h-4 w-4 text-harbor-ocean" aria-hidden="true" />
            <select
              value={location}
              onChange={(event) => setLocation(event.target.value as LocationName | "all")}
              className="w-full bg-transparent text-sm text-harbor-midnight outline-none"
            >
              <option value="all">All locations</option>
              {LOCATIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {codeRedStaffing ? (
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-harbor-midnight/70" aria-label="Code Red staffing legend">
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-red-400" />Unstaffed</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-orange-400" />Partially staffed</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-green-500" />Fully staffed</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-slate-400" />No shifts</span>
          </div>
        ) : null}
      </div>
    );
  }

  function renderShiftMonth() {
    return (
      <div className={compact ? "p-1.5" : "p-1.5 sm:p-3"}>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-harbor-ocean/10 bg-harbor-ocean/10">
          {renderWeekdayHeaders()}
          {days.map((day) => {
            const allDateShifts = getShiftsForDate(day.iso);
            const dateShifts = allDateShifts.slice(0, compact ? 1 : 2);
            const dateTimeOff = timeOffByDate.get(day.iso) ?? [];
            const dateBlackouts = blackoutByDate.get(day.iso) ?? [];
            const visibleTimeOff = dateTimeOff.slice(0, compact ? 1 : 2);
            const staffing = codeRedStaffing ? getCodeRedDayStaffing(allDateShifts, day.iso) : null;
            const staffingLabel = staffing === "unfilled" ? "Unstaffed"
              : staffing === "partial" ? "Partially staffed"
                : staffing === "full" ? "Fully staffed" : "No shifts";

            return (
              <div
                key={day.iso}
                className={cn(
                  "relative flex aspect-square min-h-0 min-w-0 flex-col items-start justify-start overflow-hidden text-left",
                  codeRedStaffing
                    ? staffing === "unfilled" ? "bg-red-100 text-red-900 hover:bg-red-200"
                      : staffing === "partial" ? "bg-orange-100 text-orange-900 hover:bg-orange-200"
                        : staffing === "full" ? "bg-green-100 text-green-900 hover:bg-green-200"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    : "bg-white hover:bg-harbor-mist",
                  compact ? "p-1" : "p-1.5 sm:p-2",
                  !day.isCurrentMonth && (codeRedStaffing ? "opacity-50" : "bg-white/60 text-harbor-midnight/40"),
                  selectedDate === day.iso && "ring-2 ring-inset ring-harbor-sky",
                  day.isToday && !codeRedStaffing && "bg-harbor-lemon/30"
                )}
              >
                <button type="button" aria-label={onRequestTimeOff
                  ? `Request time off for ${formatLongDate(day.iso)}${codeRedStaffing ? `: ${staffingLabel}` : ""}`
                  : `View ${formatLongDate(day.iso)}${codeRedStaffing ? `: ${staffingLabel}` : ""}`}
                  onClick={() => selectCalendarDate(day.iso)}
                  className="absolute inset-0 z-0 hover:bg-harbor-mist/40" />
                <div className="pointer-events-none relative z-10 flex w-full items-start justify-between gap-1">
                  <span className="self-start text-xs font-medium leading-none">{day.date.getDate()}</span>
                  {codeRedStaffing ? (
                    <span className="truncate text-[10px] font-semibold leading-none">{staffingLabel}</span>
                  ) : getNeedsCount(allDateShifts) > 0 ? (
                    <span className="truncate text-[10px] font-medium leading-none text-[#9b1c1c]">
                      Needs {getNeedsCount(allDateShifts)}
                    </span>
                  ) : null}
                </div>
                <div className={cn("pointer-events-none relative z-10 w-full min-w-0 space-y-1 overflow-hidden", compact ? "mt-1" : "mt-2")}>
                  {dateBlackouts.length > 0 ? <span className="block max-w-full truncate rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-900" title={dateBlackouts.map((item) => item.note || "Ocean Academy blackout").join("; ")}>Ocean Academy · Blackout</span> : null}
                  {dateShifts.map((shift) => (
                    <span
                      key={shift.id}
                      className={cn(
                        "block max-w-full truncate rounded-md border px-2 py-1 text-[11px]",
                        getShiftStaffingClass(shift)
                      )}
                    >
                      {shift.title}
                    </span>
                  ))}
                  {visibleTimeOff.map((request) => (
                    <button
                      type="button"
                      key={`time-off-${request.id}`}
                      onClick={() => setSelectedTimeOff(request)}
                      aria-label={`View ${timeOffStatusLabel(request).toLowerCase()} time off for ${request.employee_name}`}
                      title={`${request.employee_name} · ${getProgramLabel(request.program_name)} · ${timeOffStatusLabel(request)} ${request.isSupervisor ? "supervisor " : ""}time off${formatTimeOffHours(request) ? ` · ${formatTimeOffHours(request)}` : ""}`}
                      className={cn("pointer-events-auto block max-w-full truncate rounded-md border px-2 py-1 text-left text-[11px] hover:ring-2 hover:ring-harbor-ocean/30", timeOffClass(request))}
                    >
                      {request.employee_name} · {request.status === "approved" ? formatTimeOffHours(request) ?? (request.isSupervisor ? "Supervisor off" : "Off") : "Pending"}
                    </button>
                  ))}
                  {dateShifts.length < allDateShifts.length ? (
                    <button
                      type="button"
                      onClick={() => viewCalendarDate(day.iso)}
                      aria-label={`View all ${allDateShifts.length} shifts for ${formatLongDate(day.iso)}`}
                      className="pointer-events-auto flex items-center gap-1 text-left text-[11px] font-medium text-harbor-ocean hover:underline"
                    >
                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                      {allDateShifts.length - dateShifts.length} more
                    </button>
                  ) : null}
                  {visibleTimeOff.length < dateTimeOff.length ? (
                    <button
                      type="button"
                      onClick={() => setExpandedTimeOffDate(day.iso)}
                      aria-label={`View all ${dateTimeOff.length} time off entries for ${formatLongDate(day.iso)}`}
                      className="pointer-events-auto flex items-center gap-1 text-left text-[11px] font-medium text-green-800 hover:underline"
                    >
                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                      {dateTimeOff.length - visibleTimeOff.length} more off
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderByNameMonth() {
    return (
      <div className={compact ? "p-1.5" : "p-1.5 sm:p-3"}>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-harbor-ocean/10 bg-harbor-ocean/10">
          {renderWeekdayHeaders()}
          {days.map((day) => {
            const requests = timeOffByDate.get(day.iso) ?? [];
            const dateBlackouts = blackoutByDate.get(day.iso) ?? [];
            const visibleRequests = requests.slice(0, compact ? 2 : 3);

            return (
              <div
                key={day.iso}
                className={cn(
                  "relative flex aspect-square min-h-0 min-w-0 flex-col items-start justify-start overflow-hidden bg-white text-left",
                  compact ? "p-1" : "p-1.5 sm:p-2",
                  !day.isCurrentMonth && "bg-white/60 text-harbor-midnight/40",
                  selectedDate === day.iso && "ring-2 ring-inset ring-harbor-sky",
                  day.isToday && "bg-harbor-lemon/30"
                )}
              >
                <button type="button" aria-label={onRequestTimeOff ? `Request time off for ${formatLongDate(day.iso)}` : `View ${formatLongDate(day.iso)}`} onClick={() => selectCalendarDate(day.iso)} className="absolute inset-0 z-0 hover:bg-harbor-mist/60" />
                <span className="pointer-events-none relative z-10 self-start text-xs font-medium leading-none">{day.date.getDate()}</span>
                <div className={cn("pointer-events-none relative z-10 w-full min-w-0 space-y-1 overflow-hidden", compact ? "mt-1" : "mt-2")}>
                  {dateBlackouts.length > 0 ? <span className="block max-w-full truncate rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-900">Ocean Academy · Blackout</span> : null}
                  {visibleRequests.map((request) => (
                    <button
                      type="button"
                      key={`${request.id}-${day.iso}`}
                      onClick={() => setSelectedTimeOff(request)}
                      aria-label={`View ${timeOffStatusLabel(request).toLowerCase()} time off for ${request.employee_name}`}
                      className={cn(
                        "pointer-events-auto block max-w-full truncate rounded-md border px-2 py-1 text-left text-[11px] hover:ring-2 hover:ring-harbor-ocean/30",
                        timeOffClass(request)
                      )}
                    >
                      {request.employee_name} · {request.status === "approved" ? formatTimeOffHours(request) ?? (request.isSupervisor ? "Supervisor off" : "Off") : "Pending"}
                    </button>
                  ))}
                  {visibleRequests.length < requests.length ? (
                    <button
                      type="button"
                      onClick={() => setExpandedTimeOffDate(day.iso)}
                      aria-label={`View all ${requests.length} time off entries for ${formatLongDate(day.iso)}`}
                      className="pointer-events-auto flex items-center gap-1 text-left text-[11px] font-medium text-harbor-ocean hover:underline"
                    >
                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                      {requests.length - visibleRequests.length} more
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderWeekdayHeaders() {
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
      <div
        key={day}
        className="bg-harbor-mist px-1.5 py-1.5 text-center text-xs text-harbor-ocean"
      >
        {day}
      </div>
    ));
  }

  return (
    <section className={cn("panel w-full min-w-0 overflow-hidden", compact && "text-sm")}>
      {renderCalendarChrome()}

      {mode === "month" ? (
        renderShiftMonth()
      ) : mode === "by-name" ? (
        renderByNameMonth()
      ) : (
        <div className={compact ? "p-3" : "p-3 sm:p-4"}>
          <label className="mb-4 block sm:max-w-xs">
            <span className="label">Selected day</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="field mt-1.5"
            />
          </label>

          <div className="mb-4 flex flex-wrap items-center gap-2 text-harbor-ocean">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <p className="text-sm">{formatLongDate(selectedDate)}</p>
            {onRequestTimeOff ? (
              <button
                type="button"
                onClick={() => onRequestTimeOff(selectedDate)}
                className="word-button ml-auto"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                Request time off
              </button>
            ) : null}
            {codeRedStaffing ? (
              <span className="ml-auto text-xs font-semibold text-harbor-midnight/70">
                {getCodeRedDayStaffing(dayShifts, selectedDate) === "unfilled" ? "Unstaffed"
                  : getCodeRedDayStaffing(dayShifts, selectedDate) === "partial" ? "Partially staffed"
                    : getCodeRedDayStaffing(dayShifts, selectedDate) === "full" ? "Fully staffed" : "No shifts"}
              </span>
            ) : null}
          </div>

          {dayBlackouts.length > 0 ? <div className="mb-4 space-y-2">{dayBlackouts.map((blackout) => <p key={blackout.id} className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-900">Ocean Academy blackout{blackout.note ? ` · ${blackout.note}` : ""}</p>)}</div> : null}

          {timeOffView !== "team" && timeOffView !== "program" && showTimeOffView ? null : dayShifts.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {dayShifts.map((shift) => (
                <ShiftCard key={shift.id} shift={shift} compact>
                  {actions?.(shift)}
                </ShiftCard>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-harbor-ocean/20 bg-white/70 p-4 text-center">
              <p className="text-sm text-harbor-midnight/60">
                {emptyLabel}{codeRedStaffing ? "" : " Try another day or location filter."}
              </p>
            </div>
          )}

          {showByNameView ? (
            <div className="mt-5 border-t border-harbor-ocean/10 pt-4">
              <h3 className="text-sm font-semibold text-harbor-midnight">{showPendingTimeOff ? "Time off requests" : "Approved time off"}</h3>
              {dayTimeOff.length > 0 ? (
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {dayTimeOff.map((request) => (
                    <li key={request.id}>
                      <button type="button" onClick={() => setSelectedTimeOff(request)} className={cn("w-full rounded-lg border px-3 py-2 text-left text-sm hover:ring-2 hover:ring-harbor-ocean/30", timeOffClass(request))}>
                        <span className="block font-semibold">{request.employee_name}</span>
                        <span className="block text-xs">{getProgramLabel(request.program_name)}</span>
                        {formatTimeOffHours(request) ? <span className="block text-xs">{formatTimeOffHours(request)}</span> : null}
                        {request.status !== "approved" ? <span className="block text-xs">Pending approval</span> : null}
                        {request.isSupervisor ? <span className="block text-xs">Supervisor</span> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-harbor-midnight/60">No {showPendingTimeOff ? "time off requests" : "approved time off"} for this day.</p>
              )}
            </div>
          ) : null}

          <div className="mt-4 text-xs text-harbor-midnight/50">
            Showing {timeOffView === "team" || timeOffView === "program" || !showTimeOffView
              ? `${dayShifts.length} shift${dayShifts.length === 1 ? "" : "s"} and ${dayTimeOff.length} time off ${dayTimeOff.length === 1 ? "entry" : "entries"}`
              : `${dayTimeOff.length} time off ${dayTimeOff.length === 1 ? "entry" : "entries"}`} for{" "}
            {formatShortDate(selectedDate)}.
          </div>
        </div>
      )}
      {selectedTimeOff ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedTimeOff(null); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="calendar-time-off-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <p className="label">{timeOffStatusLabel(selectedTimeOff)} time off</p>
            <h3 id="calendar-time-off-title" className="mt-1 text-xl font-semibold text-harbor-midnight">{selectedTimeOff.employee_name}</h3>
            <dl className="mt-4 space-y-2 text-sm text-harbor-midnight">
              <div><dt className="font-semibold">Program</dt><dd>{getProgramLabel(selectedTimeOff.program_name)}</dd></div>
              <div><dt className="font-semibold">Status</dt><dd><StatusBadge value={selectedTimeOff.status} /></dd></div>
              <div><dt className="font-semibold">Date{selectedTimeOff.start_date !== selectedTimeOff.end_date ? "s" : ""}</dt><dd>{formatLongDate(selectedTimeOff.start_date)}{selectedTimeOff.start_date !== selectedTimeOff.end_date ? ` – ${formatLongDate(selectedTimeOff.end_date)}` : ""}</dd></div>
              {formatTimeOffHours(selectedTimeOff) ? <div><dt className="font-semibold">Time</dt><dd>{formatTimeOffHours(selectedTimeOff)}</dd></div> : null}
              {selectedTimeOff.isSupervisor ? <div><dt className="font-semibold">Account type</dt><dd>Supervisor</dd></div> : null}
            </dl>
            <button type="button" className="primary-button mt-5 w-full" onClick={() => setSelectedTimeOff(null)}>Close</button>
          </div>
        </div>
      ) : null}
      {expandedTimeOffDate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpandedTimeOffDate(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="calendar-day-time-off-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Time off</p>
                <h3 id="calendar-day-time-off-title" className="mt-1 text-xl font-semibold text-harbor-midnight">{formatLongDate(expandedTimeOffDate)}</h3>
              </div>
              <button type="button" onClick={() => setExpandedTimeOffDate(null)} className="ghost-button p-2" aria-label="Close time off list"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            <ul className="mt-4 space-y-2">
              {(timeOffByDate.get(expandedTimeOffDate) ?? []).map((request) => (
                <li key={request.id}>
                  <button type="button" onClick={() => { setExpandedTimeOffDate(null); setSelectedTimeOff(request); }} className="flex w-full items-center justify-between gap-3 rounded-lg border border-harbor-ocean/15 px-3 py-2 text-left text-sm hover:bg-harbor-mist">
                    <span className="min-w-0 font-medium text-harbor-midnight">{request.employee_name}</span>
                    <span className="shrink-0 text-xs text-harbor-midnight/60">{getProgramLabel(request.program_name)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
      {showProgramPicker ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowProgramPicker(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="calendar-program-picker-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Calendar view</p>
                <h3 id="calendar-program-picker-title" className="mt-1 text-xl font-semibold text-harbor-midnight">Choose a program</h3>
              </div>
              <button type="button" onClick={() => setShowProgramPicker(false)} className="ghost-button p-2" aria-label="Close program picker"><X className="h-4 w-4" /></button>
            </div>
            <label className="mt-4 block">
              <span className="text-sm font-medium text-harbor-midnight">Type the program you want to view</span>
              <input autoFocus type="search" value={programSearch} onChange={(event) => setProgramSearch(event.target.value)} className="field mt-2" placeholder="Search programs" />
            </label>
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {matchingProgramOptions.map((programName) => (
                <button key={programName} type="button" onClick={() => { setSelectedProgram(programName); setTimeOffView("program"); setShowProgramPicker(false); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-harbor-midnight hover:bg-harbor-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-harbor-ocean">
                  {getProgramLabel(programName)}
                </button>
              ))}
              {matchingProgramOptions.length === 0 ? <p className="px-3 py-2 text-sm text-harbor-midnight/60">No programs match that search.</p> : null}
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
