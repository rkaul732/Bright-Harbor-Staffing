import "server-only";

import type { TimeOffRequest } from "@/shared/types/domain";

export const REBECCA_OCEAN_DECEMBER_4_REQUEST_ID = "bdce2953-66f5-4232-a694-cdeba997a1b7";
const REBECCA_USER_ID = "1f511527-3cf1-4341-89c2-1dfd6909611e";
const HELEN_USER_ID = "26c61e43-4291-4554-b5a7-a63025ba5ca8";

export function isHelenRebeccaOceanReviewException(
  reviewerId: string,
  request: Pick<TimeOffRequest, "id" | "user_id" | "program_name" | "start_date" | "end_date" | "special_approval_requested">
) {
  return reviewerId === HELEN_USER_ID &&
    request.id === REBECCA_OCEAN_DECEMBER_4_REQUEST_ID &&
    request.user_id === REBECCA_USER_ID &&
    request.program_name === "Ocean Academy" &&
    request.start_date === "2026-12-04" &&
    request.end_date === "2026-12-04" &&
    !request.special_approval_requested;
}
