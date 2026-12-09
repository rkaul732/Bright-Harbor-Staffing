export const STAFF_PROFILE_REVIEWER_EMAILS = [
  "rkaul@brightharbor.org",
  "jmwoodward@brightharbor.org",
  "kwolf@brightharbor.org"
] as const;

const PROFILE_REVIEW_NOTIFICATION_TITLES = new Set([
  "Staff profile ready for review",
  "Program change ready for review"
]);

export function isStaffProfileReviewer(email: string) {
  return STAFF_PROFILE_REVIEWER_EMAILS.some((reviewerEmail) =>
    reviewerEmail === email.trim().toLowerCase()
  );
}

export function isProfileReviewNotification(title: string) {
  return PROFILE_REVIEW_NOTIFICATION_TITLES.has(title);
}
