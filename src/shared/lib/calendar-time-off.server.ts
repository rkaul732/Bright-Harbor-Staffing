import "server-only";

import { getRelatedProgramNames, normalizeAssignedProgramNames } from "@/shared/lib/constants";
import { getDemoDashboardData } from "@/shared/lib/demo-data";
import { createSupabaseAdminClient, hasSupabaseServiceRoleKey } from "@/shared/lib/supabase/admin";
import type { AppRole, CalendarTimeOffEntry, DashboardData, ProgramName, TimeOffRequest } from "@/shared/types/domain";

type ApprovedCalendarRow = Pick<
  TimeOffRequest,
  "id" | "user_id" | "employee_name" | "program_name" | "start_date" | "end_date" | "start_time" | "end_time" | "status"
>;

function viewerPrograms(data: DashboardData): ProgramName[] {
  const userId = data.currentUser.id;
  if (data.currentUser.role === "employee") {
    return data.workerProfiles.find((profile) => profile.user_id === userId)?.approved_program_names ?? [];
  }
  if (data.currentUser.role === "supervisor") {
    return data.supervisorProfiles.find((profile) => profile.user_id === userId)?.program_names ?? [];
  }
  return data.adminProfiles.find((profile) => profile.user_id === userId)?.program_names ?? [];
}

export function scopeApprovedCalendarTimeOff(
  data: DashboardData,
  rows: ApprovedCalendarRow[],
  roles: Map<string, AppRole>,
  hideNames = data.currentUser.role === "employee"
): CalendarTimeOffEntry[] {
  const teamPrograms = new Set(
    normalizeAssignedProgramNames(viewerPrograms(data)).flatMap(getRelatedProgramNames)
  );

  return rows.flatMap((request, index) => {
    const requesterRole = roles.get(request.user_id);
    if (request.status !== "approved" || !requesterRole) return [];
    if (hideNames && request.user_id === data.currentUser.id) return [];
    if (requesterRole !== "supervisor" && !teamPrograms.has(request.program_name)) return [];

    return [{
      id: hideNames ? `anonymous-approved-${index}` : request.id,
      employee_name: hideNames ? "Staff member" : request.employee_name,
      program_name: request.program_name,
      start_date: request.start_date,
      end_date: request.end_date,
      start_time: request.start_time ?? null,
      end_time: request.end_time ?? null,
      status: request.status,
      isSupervisor: requesterRole === "supervisor",
      isAnonymous: hideNames
    }];
  });
}

export function scopeEmployeeViewRequests(data: DashboardData): DashboardData {
  return {
    ...data,
    timeOffRequests: data.timeOffRequests.filter((request) => request.user_id === data.currentUser.id)
  };
}

export async function getApprovedCalendarTimeOffForViewer(
  data: DashboardData,
  { hideNames = data.currentUser.role === "employee" }: { hideNames?: boolean } = {}
): Promise<CalendarTimeOffEntry[]> {
  if (data.isDemo) {
    const demo = getDemoDashboardData("admin");
    return scopeApprovedCalendarTimeOff(
      data,
      demo.timeOffRequests,
      new Map(demo.users.map((user) => [user.id, user.role])),
      hideNames
    );
  }
  if (!hasSupabaseServiceRoleKey()) return [];

  const admin = createSupabaseAdminClient();
  const roles = new Map<string, AppRole>();
  const requests: ApprovedCalendarRow[] = [];
  const pageSize = 500;

  for (let start = 0; ; start += pageSize) {
    const { data: users, error } = await admin.from("users")
      .select("id,role")
      .order("id", { ascending: true })
      .range(start, start + pageSize - 1);
    if (error) throw new Error("Could not load calendar member roles.");
    users?.forEach((user) => roles.set(user.id, user.role as AppRole));
    if ((users?.length ?? 0) < pageSize) break;
  }

  for (let start = 0; ; start += pageSize) {
    const { data: approved, error } = await admin.from("time_off_requests")
      .select("id,user_id,employee_name,program_name,start_date,end_date,start_time,end_time,status")
      .eq("status", "approved")
      .order("start_date", { ascending: true })
      .order("id", { ascending: true })
      .range(start, start + pageSize - 1);
    if (error) throw new Error("Could not load approved calendar time off.");
    requests.push(...((approved ?? []) as ApprovedCalendarRow[]));
    if ((approved?.length ?? 0) < pageSize) break;
  }

  return scopeApprovedCalendarTimeOff(data, requests, roles, hideNames);
}
