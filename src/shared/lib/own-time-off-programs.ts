import { PROGRAMS, normalizeAssignedProgramNames } from "@/shared/lib/constants";
import type { DashboardData, ProgramName } from "@/shared/types/domain";

export function getOwnTimeOffProgramNames(data: DashboardData): ProgramName[] {
  const userId = data.currentUser.id;

  if (data.currentUser.role === "admin") {
    const profile = data.adminProfiles.find((item) => item.user_id === userId && item.status === "approved");
    return profile?.is_super_admin ? PROGRAMS : normalizeAssignedProgramNames(profile?.program_names ?? []);
  }

  if (data.currentUser.role === "supervisor") {
    const profile = data.supervisorProfiles.find((item) => item.user_id === userId && item.status === "approved");
    return normalizeAssignedProgramNames(profile?.program_names ?? []);
  }

  const profile = data.workerProfiles.find((item) => item.user_id === userId && item.status !== "suspended");
  return normalizeAssignedProgramNames(profile?.approved_program_names ?? []);
}
