import type { DashboardData } from "@/shared/types/domain";
import { isStaffProfileReviewer } from "@/shared/lib/profile-review";

export function hasAdminAccess(data: DashboardData) {
  return (
    data.currentUser.role === "admin" &&
    data.adminProfiles.some(
      (profile) =>
        profile.user_id === data.currentUser.id && profile.status === "approved"
    )
  );
}

export function hasSupervisorAccess(data: DashboardData) {
  return (
    data.currentUser.role === "supervisor" &&
    data.supervisorProfiles.some(
      (profile) =>
        profile.user_id === data.currentUser.id &&
        profile.status === "approved"
    )
  );
}

export function hasSuperAdminAccess(data: DashboardData) {
  return (
    data.currentUser.role === "admin" &&
    data.adminProfiles.some(
      (profile) =>
        profile.user_id === data.currentUser.id &&
        profile.status === "approved" &&
        profile.is_super_admin === true
    )
  );
}

export function hasProfileReviewAccess(data: DashboardData) {
  return hasAdminAccess(data) && isStaffProfileReviewer(data.currentUser.email);
}
