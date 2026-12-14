"use client";

import { useState, type ReactNode } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  ClipboardList,
  X
} from "lucide-react";
import { DashboardShell } from "@/shared/components/DashboardShell";
import { ShiftCard } from "@/shared/components/ShiftCard";
import { AdSlots } from "@/shared/components/AdSlots";
import { StatusBadge } from "@/shared/components/StatusBadge";
import {
  FIXED_EMERGENCY_PAY_RATE,
  FIXED_STANDARD_PAY_RATE,
  canUseShiftExchange,
  getProgramLabel,
  getProfileProgramNames
} from "@/shared/lib/constants";
import { EmployeeCoveragePostForm } from "@/features/shifts/components/ShiftPostForms";
import { RequestShiftForm } from "@/features/shifts/components/ShiftActionForms";
import { WorkerProfileForm } from "@/features/profiles/components/ProfileForms";
import { RescindTimeOffRequestControl, TimeOffRequestForm } from "@/features/time-off/components/TimeOffForms";
import {
  MyCalendarBoard,
  type MyCalendarEvent
} from "@/features/dashboard/components/MyCalendarBoard";
import { formatEasternTimestamp, parseLocalDate, sortShifts, todayEasternISO, todayISO } from "@/shared/lib/dates";
import { formatTimeOffHours, formatTimeOffSchedule, getTimeOffTypeLabel } from "@/shared/lib/time-off";
import { getOwnTimeOffProgramNames } from "@/shared/lib/own-time-off-programs";
import type { TeamTimeOffDate } from "@/shared/lib/team-time-off";
import type {
  CalendarTimeOffEntry,
  DashboardData,
  ProgramName,
  ShiftPost,
  TimeOffRequest
} from "@/shared/types/domain";

type EmployeeModalKey = "post-shift" | "time-off" | "profile" | "approved-time-off";

function getEmployeeScheduledShifts(data: DashboardData) {
  const approvedShiftIds = data.requests
    .filter(
      (request) =>
        request.requestor_id === data.currentUser.id && request.status === "approved"
    )
    .map((request) => request.shift_id);

  return sortShifts(
    data.shifts.filter((shift) => approvedShiftIds.includes(shift.id))
  );
}

function isInSelectedPrograms(
  programName: ProgramName | string | null | undefined,
  programNames: ProgramName[]
) {
  return Boolean(programName && programNames.includes(programName as ProgramName));
}

function isPriorityWeekendShift(shift: ShiftPost) {
  const day = parseLocalDate(shift.shift_date).getDay();
  return day === 0 || day === 5 || day === 6;
}

function getPriorityAvailableShifts(shifts: ShiftPost[]) {
  const priority = new Map<string, ShiftPost>();

  sortShifts(shifts)
    .filter(isPriorityWeekendShift)
    .slice(0, 6)
    .forEach((shift) => priority.set(shift.id, shift));

  sortShifts(shifts)
    .slice(0, 3)
    .forEach((shift) => priority.set(shift.id, shift));

  return sortShifts([...priority.values()]).slice(0, 9);
}

export function EmployeeDashboard({
  data,
  approvedCalendarTimeOff = [],
  teamTimeOffDates = [],
  teamAvailabilityAvailable = true
}: {
  data: DashboardData;
  approvedCalendarTimeOff?: CalendarTimeOffEntry[];
  teamTimeOffDates?: TeamTimeOffDate[];
  teamAvailabilityAvailable?: boolean;
}) {
  const [activeModal, setActiveModal] = useState<EmployeeModalKey | null>(null);
  const [timeOffStartDate, setTimeOffStartDate] = useState("");
  const [timeOffProgramName, setTimeOffProgramName] = useState<ProgramName | undefined>();
  const profile = data.workerProfiles.find(
    (workerProfile) => workerProfile.user_id === data.currentUser.id
  );
  const approvedTimeOffProgramNames = getOwnTimeOffProgramNames(data);
  const selectedProgramNames = data.currentUser.role === "employee"
    ? getProfileProgramNames(profile)
    : approvedTimeOffProgramNames;
  const calendarProgramNames = [...new Set([...selectedProgramNames, ...approvedTimeOffProgramNames])];
  const pendingProgramChange = profile?.status === "pending";
  const programLabel = selectedProgramNames.length
    ? selectedProgramNames.join(", ")
    : "No programs selected";
  const canExchangeShifts = data.currentUser.role === "employee" && canUseShiftExchange(selectedProgramNames);
  const visibleShifts = data.shifts.filter((shift) =>
    isInSelectedPrograms(shift.program_name, selectedProgramNames)
  );
  const visibleShiftIds = new Set(visibleShifts.map((shift) => shift.id));
  const visibleData = { ...data, shifts: visibleShifts };
  const scheduledShifts = getEmployeeScheduledShifts(visibleData);
  const pickupRequests = data.requests.filter(
    (request) =>
      request.requestor_id === data.currentUser.id && visibleShiftIds.has(request.shift_id)
  );
  const myCoveragePosts = sortShifts(
    visibleShifts.filter((shift) => shift.owner_user_id === data.currentUser.id)
  );
  const availableShifts = sortShifts(
    visibleShifts.filter(
      (shift) =>
        shift.status === "open" &&
        shift.shift_date >= todayEasternISO() &&
        shift.owner_user_id !== data.currentUser.id &&
        shift.openings > shift.filled_openings
    )
  );
  const priorityAvailableShifts = getPriorityAvailableShifts(availableShifts);
  const myTimeOffRequests = [...data.timeOffRequests]
    .filter((request) => request.user_id === data.currentUser.id)
    .sort((first, second) => first.start_date.localeCompare(second.start_date));
  const visibleAdSlots = data.adSlots.filter((ad) =>
    isInSelectedPrograms(ad.program_name, selectedProgramNames)
  );
  const myCalendarEvents: MyCalendarEvent[] = [
    ...scheduledShifts.map((shift) => ({
      id: `scheduled-${shift.id}`,
      title: shift.title,
      date: shift.shift_date,
      program_name: shift.program_name,
      kind: "scheduled_shift" as const,
      status: "approved" as const,
      shift,
      note: shift.details
    })),
    ...myCoveragePosts.map((shift) => ({
      id: `posted-${shift.id}`,
      title: shift.title,
      date: shift.shift_date,
      program_name: shift.program_name,
      kind: "posted_shift" as const,
      status: shift.status === "cancelled" ? "cancelled" as const : undefined,
      shift,
      note: shift.details
    })),
    ...pickupRequests
      .filter((request) => request.status !== "approved")
      .flatMap((request): MyCalendarEvent[] => {
        const shift = visibleShifts.find((item) => item.id === request.shift_id);
        return shift
          ? [
              {
                id: `pickup-${request.id}`,
                title: shift.title,
                date: shift.shift_date,
                program_name: shift.program_name,
                kind: "pickup_request" as const,
                status: request.status,
                shift,
                note: request.note
              }
            ]
          : [];
      }),
    ...myTimeOffRequests.filter((request) => request.status !== "cancelled").map((request) => ({
      id: `time-off-${request.id}`,
      title: `${getTimeOffTypeLabel(request.leave_type)} request`,
      date: request.start_date,
      endDate: request.end_date,
      program_name: request.program_name,
      kind: "time_off" as const,
      status: request.status,
      note: request.reason,
      timeRange: formatTimeOffHours(request)
    })),
    ...data.oceanAcademyBlackouts.map((blackout) => ({
      id: `blackout-${blackout.id}`,
      title: "Ocean Academy blackout",
      date: blackout.start_date,
      endDate: blackout.end_date,
      program_name: "Ocean Academy" as const,
      kind: "blackout" as const,
      note: blackout.note || "Time off on this date requires special supervisor approval."
    }))
  ];


  const pendingTimeOffRequests = myTimeOffRequests
    .filter((request) => request.status === "pending_supervisor_approval")
    .sort((first, second) => second.created_at.localeCompare(first.created_at));
  const approvedTimeOffRequests = myTimeOffRequests
    .filter((request) => request.status === "approved")
    .sort((first, second) => {
      const firstIsUpcoming = first.end_date >= todayEasternISO();
      const secondIsUpcoming = second.end_date >= todayEasternISO();
      if (firstIsUpcoming !== secondIsUpcoming) return firstIsUpcoming ? -1 : 1;
      return firstIsUpcoming
        ? first.start_date.localeCompare(second.start_date)
        : second.start_date.localeCompare(first.start_date);
    });
  const recentTimeOffRequests = [
    ...pendingTimeOffRequests,
    ...myTimeOffRequests
      .filter((request) => request.status !== "pending_supervisor_approval")
      .sort((first, second) => second.created_at.localeCompare(first.created_at))
      .slice(0, Math.max(0, 3 - pendingTimeOffRequests.length))
  ];
  const recentCoveragePosts = [...myCoveragePosts]
    .sort((first, second) => second.created_at.localeCompare(first.created_at))
    .slice(0, 3);
  const recentSavedShifts = data.savedShifts
    .filter((saved) => saved.user_id === data.currentUser.id && visibleShiftIds.has(saved.shift_id))
    .sort((first, second) => second.created_at.localeCompare(first.created_at))
    .flatMap((saved) => {
      const shift = visibleShifts.find((item) => item.id === saved.shift_id);
      return shift ? [shift] : [];
    })
    .slice(0, 3);
  const hasSidebarContent =
    (canExchangeShifts &&
      (priorityAvailableShifts.length > 0 ||
        recentCoveragePosts.length > 0 ||
        recentSavedShifts.length > 0)) ||
    recentTimeOffRequests.length > 0 ||
    visibleAdSlots.length > 0;

  return (
    <DashboardShell role="employee" data={data} onProfileClick={() => setActiveModal("profile")}>
      {!canExchangeShifts ? (
        <section className="mb-4 rounded-lg border border-harbor-sky/20 bg-white/80 p-3 text-sm leading-6 text-harbor-midnight/70 shadow-line">
          Your selected program access is{" "}
          <span className="font-medium text-harbor-midnight">{programLabel}</span>.
          Choose one or more programs in your profile to unlock shift posting and pickup.
        </section>
      ) : null}

      <EmployeeRequestOverview
        requests={myTimeOffRequests}
        programLabel={approvedTimeOffProgramNames.length ? approvedTimeOffProgramNames.join(", ") : "awaiting program approval"}
        onApprovedClick={() => setActiveModal("approved-time-off")}
        onRequestTimeOff={() => {
          setTimeOffStartDate("");
          setTimeOffProgramName(undefined);
          setActiveModal("time-off");
        }}
      />

      <div
        className={`grid min-w-0 gap-4 ${hasSidebarContent ? "xl:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]" : ""}`}
      >
        <div className="min-w-0">
          <MyCalendarBoard
            events={myCalendarEvents}
            programNames={calendarProgramNames}
            teamProgramNames={approvedTimeOffProgramNames}
            approvedTimeOff={approvedCalendarTimeOff}
            availableShifts={canExchangeShifts ? availableShifts : []}
            showShiftTools={canExchangeShifts}
            onRequestTimeOff={(date, programName) => {
              setTimeOffStartDate(date);
              setTimeOffProgramName(programName);
              setActiveModal("time-off");
            }}
            onPostShift={() => setActiveModal("post-shift")}
          />
        </div>
        {hasSidebarContent ? (
          <EmployeeRightMenu
            priorityShifts={priorityAvailableShifts}
            timeOffRequests={recentTimeOffRequests}
            postedShifts={recentCoveragePosts}
            savedShifts={recentSavedShifts}
            ads={visibleAdSlots}
            showShiftWidgets={canExchangeShifts}
          />
        ) : null}
      </div>

      <EmployeeWidgetModal
        title="Approved Time Off"
        eyebrow="Your approved requests"
        maxWidth="compact"
        open={activeModal === "approved-time-off"}
        onClose={() => setActiveModal(null)}
      >
        <div className="grid gap-3">
          {approvedTimeOffRequests.length > 0 ? (
            approvedTimeOffRequests.map((request) => <TimeOffCard key={request.id} request={request} />)
          ) : (
            <p className="text-sm text-harbor-midnight/65">You have no approved time off requests.</p>
          )}
        </div>
      </EmployeeWidgetModal>

      <EmployeeWidgetModal
        title="Post Shift"
        eyebrow="Coverage request"
        maxWidth="medium"
        open={activeModal === "post-shift"}
        onClose={() => setActiveModal(null)}
      >
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full border border-harbor-ocean/10 bg-white px-3 py-2 text-harbor-midnight/72">
            Standard: ${FIXED_STANDARD_PAY_RATE.toFixed(2)} hourly
          </span>
          <span className="rounded-full border border-harbor-lemon bg-harbor-lemon/60 px-3 py-2 text-harbor-midnight/72">
            Emergency: ${FIXED_EMERGENCY_PAY_RATE.toFixed(2)} hourly
          </span>
        </div>
        <EmployeeCoveragePostForm programNames={selectedProgramNames} />
      </EmployeeWidgetModal>

      <EmployeeWidgetModal
        title="Request Time Off"
        eyebrow="Submit for approval"
        maxWidth="compact"
        open={activeModal === "time-off"}
        onClose={() => setActiveModal(null)}
      >
        <TimeOffRequestForm
          programNames={approvedTimeOffProgramNames}
          initialStartDate={timeOffStartDate}
          initialProgramName={timeOffProgramName}
          existingRequests={data.timeOffRequests.filter((request) => request.user_id === data.currentUser.id)}
          teamTimeOffDates={teamTimeOffDates}
          blackouts={data.oceanAcademyBlackouts}
          teamAvailabilityAvailable={teamAvailabilityAvailable}
        />
      </EmployeeWidgetModal>

      <EmployeeWidgetModal
        title="My Profile"
        eyebrow="Profile settings"
        open={activeModal === "profile"}
        onClose={() => setActiveModal(null)}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {pendingProgramChange ? <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800">Program change pending</span> : null}
          <p className="text-sm text-harbor-midnight/60">Selected programs: {programLabel}</p>
        </div>
        {pendingProgramChange ? (
          <p className="mb-4 text-sm text-harbor-midnight/70">You can keep using your account. Time off requests use your approved programs until the change is reviewed.</p>
        ) : null}
        <WorkerProfileForm data={data} />
      </EmployeeWidgetModal>
    </DashboardShell>
  );
}

function EmployeeRequestOverview({
  requests,
  programLabel,
  onApprovedClick,
  onRequestTimeOff
}: {
  requests: TimeOffRequest[];
  programLabel: string;
  onApprovedClick: () => void;
  onRequestTimeOff: () => void;
}) {
  const pending = requests.filter(
    (request) => request.status === "pending_supervisor_approval"
  ).length;
  const approved = requests.filter((request) => request.status === "approved").length;
  const declined = requests.filter((request) => request.status === "declined").length;
  const activeRequests = requests.filter((request) => request.status !== "cancelled");
  const upcoming =
    activeRequests.find((request) => request.end_date >= todayISO()) ??
    [...activeRequests].sort((first, second) => second.created_at.localeCompare(first.created_at))[0];

  return (
    <section
      className={`mb-4 grid min-w-0 gap-3 ${upcoming ? "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]" : ""}`}
    >
      <div className="panel relative overflow-hidden p-5 shadow-soft sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-harbor-sky via-harbor-ocean to-harbor-lemon" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="label">Employee requests</p>
            <h1 className="mt-3 text-2xl font-semibold leading-tight text-harbor-midnight sm:text-3xl">
              Your time off and schedule, in one place.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-harbor-midnight/62">
              Submit dates for approval, then watch the status update here and on your
              calendar. Your current program access is {programLabel}.
            </p>
          </div>
          <button type="button" onClick={onRequestTimeOff} className="primary-button shrink-0">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            Request Time Off
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <EmployeeQueueMetric
            icon={CalendarClock}
            label="Pending"
            value={pending}
            detail="Awaiting review"
          />
          <EmployeeQueueMetric
            icon={CalendarCheck}
            label="Approved"
            value={approved}
            detail="Confirmed time off"
            onClick={onApprovedClick}
          />
          <EmployeeQueueMetric
            icon={CalendarX}
            label="Declined"
            value={declined}
            detail="Needs follow up"
          />
        </div>
      </div>

      {upcoming ? (
        <div className="panel p-3 sm:p-4">
          <p className="label">Current queue</p>
          <div className="mt-3 rounded-lg border border-harbor-ocean/10 bg-harbor-mist/60 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-harbor-midnight">{getTimeOffTypeLabel(upcoming.leave_type)}</p>
                <p className="mt-1 text-xs text-harbor-midnight/55">{formatTimeOffSchedule(upcoming)}</p>
              </div>
              <StatusBadge value={upcoming.status} />
            </div>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-harbor-midnight/65">
              {upcoming.reason}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function EmployeeQueueMetric({
  icon: Icon,
  label,
  value,
  detail,
  onClick
}: {
  icon: typeof CalendarClock;
  label: string;
  value: number;
  detail: string;
  onClick?: () => void;
}) {
  const content = <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-harbor-midnight/55">
          {label}
        </p>
        <Icon className="h-4 w-4 text-harbor-ocean" aria-hidden="true" />
      </div>
      <p className="mt-2 text-3xl font-semibold text-harbor-midnight">{value}</p>
      <p className="mt-1 text-xs text-harbor-midnight/55">{detail}</p>
  </>;
  const className = "rounded-xl border border-harbor-ocean/10 bg-harbor-mist/45 p-4 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} transition hover:border-harbor-sky hover:bg-harbor-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-harbor-ocean`} aria-label="View approved time off requests">
      {content}
    </button>
  ) : <div className={className}>{content}</div>;
}

function EmployeeRightMenu({
  priorityShifts,
  timeOffRequests,
  postedShifts,
  savedShifts,
  ads,
  showShiftWidgets
}: {
  priorityShifts: ShiftPost[];
  timeOffRequests: TimeOffRequest[];
  postedShifts: ShiftPost[];
  savedShifts: ShiftPost[];
  ads: DashboardData["adSlots"];
  showShiftWidgets: boolean;
}) {
  return (
    <aside className="min-w-0 space-y-3">
      {showShiftWidgets && priorityShifts.length > 0 ? (
        <EmployeeSideWidget
          title="Priority open shifts"
          subtitle="Weekends and nearest openings"
          count={priorityShifts.length}
        >
          <div className="grid gap-3">
            {priorityShifts.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} compact>
                <RequestShiftForm shift={shift} />
              </ShiftCard>
            ))}
          </div>
        </EmployeeSideWidget>
      ) : null}
      {timeOffRequests.length > 0 ? (
        <EmployeeSideWidget
          title="Time off requests"
          subtitle="Pending requests and recent history"
          count={timeOffRequests.length}
        >
          <div className="grid gap-3">
            {timeOffRequests.map((request) => (
              <TimeOffCard key={request.id} request={request} />
            ))}
          </div>
        </EmployeeSideWidget>
      ) : null}

      {showShiftWidgets && postedShifts.length > 0 ? (
        <EmployeeSideWidget
          title="Posted shifts"
          subtitle="Most recent coverage posts"
          count={postedShifts.length}
        >
          <div className="grid gap-3">
            {postedShifts.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} compact />
            ))}
          </div>
        </EmployeeSideWidget>
      ) : null}

      {showShiftWidgets && savedShifts.length > 0 ? (
        <EmployeeSideWidget
          title="Saved shifts"
          subtitle="Most recent saved openings"
          count={savedShifts.length}
        >
          <div className="grid gap-3">
            {savedShifts.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} compact />
            ))}
          </div>
        </EmployeeSideWidget>
      ) : null}

      {ads.length > 0 ? (
        <EmployeeSideWidget
          title="Program notices"
          subtitle="Promoted openings"
          count={ads.length}
        >
          <AdSlots ads={ads} />
        </EmployeeSideWidget>
      ) : null}
    </aside>
  );
}

function EmployeeSideWidget({
  title,
  subtitle,
  count,
  children
}: {
  title: string;
  subtitle: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="label">{subtitle}</p>
          <h2 className="mt-1 text-base font-medium text-harbor-midnight">{title}</h2>
        </div>
        <span className="rounded-full border border-harbor-sky/20 bg-harbor-mist px-2 py-0.5 text-xs font-medium text-harbor-ocean">
          {count}
        </span>
      </div>
      {children}
    </section>
  );
}

function EmployeeWidgetModal({
  title,
  eyebrow,
  maxWidth = "wide",
  open,
  onClose,
  children
}: {
  title: string;
  eyebrow: string;
  maxWidth?: "compact" | "medium" | "wide";
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;

  const widthClass =
    maxWidth === "compact" ? "max-w-2xl" : maxWidth === "medium" ? "max-w-3xl" : "max-w-5xl";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-harbor-midnight/35 px-3 py-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`employee-modal-${title}`}
    >
      <section className={`max-h-[88vh] w-full ${widthClass} overflow-auto rounded-lg border border-white/70 bg-white p-4 shadow-soft sm:p-5`}>
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-start justify-between gap-4 border-b border-harbor-ocean/10 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-5 sm:-mt-5 sm:px-5">
          <div>
            <p className="label">{eyebrow}</p>
            <h2
              id={`employee-modal-${title}`}
              className="mt-1 text-xl font-medium text-harbor-midnight"
            >
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="ghost-button px-1.5" aria-label="Close">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function TimeOffCard({ request }: { request: TimeOffRequest }) {
  return (
    <article className="rounded-lg border border-harbor-ocean/10 bg-white p-3 shadow-line">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-harbor-midnight">{getTimeOffTypeLabel(request.leave_type)}</p>
          <p className="mt-1 text-xs text-harbor-midnight/55">{formatTimeOffSchedule(request)}</p>
        </div>
        <StatusBadge value={request.status} />
      </div>
      <p className="mt-3 text-sm leading-6 text-harbor-midnight/65">
        {request.reason}
      </p>
      <p className="mt-2 text-xs text-harbor-midnight/50">
        {getProgramLabel(request.program_name)}
      </p>
      {request.reviewed_at && (request.status === "approved" || request.status === "declined") ? (
        <p className="mt-2 text-xs text-harbor-midnight/60">
          {request.status === "approved" ? "Approved" : "Declined"} on{" "}
          <time dateTime={request.reviewed_at}>{formatEasternTimestamp(request.reviewed_at)}</time>
        </p>
      ) : null}
      {request.review_comment ? (
        <p className="mt-3 rounded-lg bg-harbor-mist p-3 text-sm leading-6 text-harbor-midnight/70">
          <span className="font-medium text-harbor-midnight">Admin comment:</span>{" "}
          {request.review_comment}
        </p>
      ) : null}
      {request.status === "pending_supervisor_approval" || request.status === "approved" ? (
        <RescindTimeOffRequestControl requestId={request.id} status={request.status} />
      ) : null}
    </article>
  );
}
