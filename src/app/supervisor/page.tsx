import { redirect } from "next/navigation";
import { SupervisorDashboard } from "@/features/dashboard/components/SupervisorDashboard";
import { hasSupervisorAccess } from "@/shared/lib/access";
import { getDashboardData } from "@/shared/lib/dashboard-data";
import { getApprovedCalendarTimeOffForViewer } from "@/shared/lib/calendar-time-off.server";

export const dynamic = "force-dynamic";

export default async function SupervisorPage() {
  const data = await getDashboardData("supervisor");

  if (!hasSupervisorAccess(data)) {
    redirect("/employee");
  }

  const approvedCalendarTimeOff = await getApprovedCalendarTimeOffForViewer(data);
  return <SupervisorDashboard data={data} approvedCalendarTimeOff={approvedCalendarTimeOff} />;
}
