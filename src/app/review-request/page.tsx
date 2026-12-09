import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { formatEasternTimestamp } from "@/shared/lib/dates";
import { getProgramLabel } from "@/shared/lib/constants";
import { formatTimeOffSchedule, getTimeOffTypeLabel } from "@/shared/lib/time-off";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { createSupabaseAdminClient, hasSupabaseServiceRoleKey } from "@/shared/lib/supabase/admin";
import type { AppRole, TimeOffRequest } from "@/shared/types/domain";

export const dynamic = "force-dynamic";

export default async function ReviewRequestPage({
  searchParams
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth?mode=sign-in&next=${encodeURIComponent(`/review-request?id=${id}`)}`);
  }

  const { data: member } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
  const role = member?.role as AppRole | undefined;
  if (role !== "admin" && role !== "supervisor") redirect("/employee");
  const profileTable = role === "admin" ? "admin_profiles" : "supervisor_profiles";
  const { data: reviewerProfile } = await supabase.from(profileTable)
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (reviewerProfile?.status !== "approved") redirect("/employee");
  const dashboardPath = role === "admin" ? "/admin" : "/supervisor";
  if (!hasSupabaseServiceRoleKey()) redirect(dashboardPath);

  const admin = createSupabaseAdminClient();
  const { data: delivery } = await admin.from("automated_email_deliveries")
    .select("id")
    .eq("recipient_user_id", user.id)
    .eq("request_id", id)
    .eq("event_type", "request_submitted")
    .eq("status", "sent")
    .contains("metadata", { purpose: "reviewer", requestId: id })
    .limit(1)
    .maybeSingle();
  if (!delivery) notFound();

  const { data: request } = await admin.from("time_off_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!request) notFound();
  if (request.status !== "cancelled") redirect(dashboardPath);

  const timeOff = request as TimeOffRequest;
  return (
    <main className="relative flex min-h-[calc(100vh-84px)] items-center justify-center bg-harbor-mist px-4 py-8">
      <section role="dialog" aria-modal="true" aria-labelledby="rescinded-request-title" className="w-full max-w-xl rounded-2xl border border-harbor-ocean/15 bg-white p-6 shadow-lift sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="label mt-5 text-harbor-ocean">Request update</p>
        <h1 id="rescinded-request-title" className="mt-2 text-2xl font-semibold text-harbor-midnight">This request has been rescinded</h1>
        <p className="mt-3 text-sm leading-6 text-harbor-midnight/70">
          {timeOff.employee_name} withdrew this time off request after the review email was sent. No approval or denial is needed.
        </p>
        <dl className="mt-6 grid gap-3 rounded-xl bg-harbor-mist p-4 text-sm text-harbor-midnight sm:grid-cols-2">
          <div><dt className="font-semibold">Staff member</dt><dd className="mt-1">{timeOff.employee_name}</dd></div>
          <div><dt className="font-semibold">Program</dt><dd className="mt-1">{getProgramLabel(timeOff.program_name)}</dd></div>
          <div><dt className="font-semibold">Time off type</dt><dd className="mt-1">{getTimeOffTypeLabel(timeOff.leave_type)}</dd></div>
          <div><dt className="font-semibold">Submitted</dt><dd className="mt-1"><time dateTime={timeOff.created_at}>{formatEasternTimestamp(timeOff.created_at)}</time></dd></div>
          <div className="sm:col-span-2"><dt className="font-semibold">Requested dates</dt><dd className="mt-1">{formatTimeOffSchedule(timeOff)}</dd></div>
          {timeOff.reason ? <div className="sm:col-span-2"><dt className="font-semibold">Request note</dt><dd className="mt-1 whitespace-pre-wrap">{timeOff.reason}</dd></div> : null}
        </dl>
        <Link href={dashboardPath} className="primary-button mt-6 inline-flex">Go to dashboard</Link>
      </section>
    </main>
  );
}
