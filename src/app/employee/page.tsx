import { EmployeeDashboard } from "@/features/dashboard/components/EmployeeDashboard";
import { getDashboardData } from "@/shared/lib/dashboard-data";
import { getApprovedCalendarTimeOffForViewer } from "@/shared/lib/calendar-time-off.server";
import { getTeamTimeOffDatesForCalendar } from "@/shared/lib/team-time-off.server";
import { getOwnTimeOffProgramNames } from "@/shared/lib/own-time-off-programs";

export const dynamic = "force-dynamic";

export default async function EmployeePage() {
  const data = await getDashboardData("employee");
  const approvedPrograms = getOwnTimeOffProgramNames(data);
  const [teamAvailability, approvedCalendarTimeOff] = await Promise.all([
    getTeamTimeOffDatesForCalendar(data.currentUser.id, approvedPrograms),
    getApprovedCalendarTimeOffForViewer(data)
  ]);

  return <EmployeeDashboard data={data} approvedCalendarTimeOff={approvedCalendarTimeOff} teamTimeOffDates={teamAvailability.dates} teamAvailabilityAvailable={teamAvailability.available} />;
}
