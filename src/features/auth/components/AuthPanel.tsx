"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LogIn, UserPlus } from "lucide-react";
import { ROLE_DASHBOARD_PATHS } from "@/shared/lib/constants";
import { isSupabaseConfigured } from "@/shared/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/shared/lib/supabase/browser";
import { getPasswordRequirementMessage } from "@/shared/lib/password";
import { AvailabilityCheckboxGroup } from "@/shared/components/AvailabilityCheckboxGroup";

type AuthMode = "sign-in" | "sign-up";

async function recordLastLogin(supabase: ReturnType<typeof createSupabaseBrowserClient>) {
  try {
    await supabase.rpc("record_current_user_login", {
      login_at: new Date().toISOString()
    });
  } catch {
    // Last-login tracking should not block account access.
  }
}

async function dashboardPathForSignedInUser(
  supabase: ReturnType<typeof createSupabaseBrowserClient>,
  userId?: string
) {
  if (!userId) {
    return ROLE_DASHBOARD_PATHS.employee;
  }

  const { data } = await supabase
    .from("users")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  const role = data?.role;

  if (role === "admin" || role === "supervisor" || role === "employee") {
    return ROLE_DASHBOARD_PATHS[role];
  }

  return ROLE_DASHBOARD_PATHS.employee;
}

export function AuthPanel({
  nextPath,
  initialMode = "sign-in",
  confirmationComplete = false,
  confirmationError = false,
  passwordUpdated = false
}: {
  nextPath?: string;
  initialMode?: AuthMode;
  confirmationComplete?: boolean;
  confirmationError?: boolean;
  passwordUpdated?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [availability, setAvailability] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(
    confirmationError
      ? "We could not confirm your email from that link. Request a new confirmation link or contact an administrator."
      : passwordUpdated
        ? "Your new password is saved. Sign in with it to select your programs and finish account setup."
        : confirmationComplete
          ? "Your Bright Harbor email is confirmed. Sign in with the password you created to finish setting up your account."
          : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const configured = useMemo(() => isSupabaseConfigured(), []);

  async function handleForgotPassword() {
    setMessage(null);

    if (!email.includes("@")) {
      setMessage("Enter your email first, then choose Forgot password.");
      return;
    }

    if (!configured) {
      setMessage("Demo mode is active. Password reset emails require Supabase Auth.");
      return;
    }

    setIsSendingReset(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset`
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage("Check your email for a password reset link.");
    } finally {
      setIsSendingReset(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail.includes("@")) {
      setMessage("Use a valid email address.");
      return;
    }

    if (mode === "sign-up") {
      if (!/^[^@\s]+@brightharbor\.org$/i.test(normalizedEmail)) {
        const errorMessage = "You must use your Bright Harbor Email.";
        setMessage(errorMessage);
        window.alert(errorMessage);
        return;
      }

      const passwordRequirementMessage = getPasswordRequirementMessage(password);

      if (passwordRequirementMessage) {
        setMessage(passwordRequirementMessage);
        return;
      }
    }

    if (mode === "sign-in" && password.length < 1) {
      setMessage("Enter your password.");
      return;
    }

    if (mode === "sign-up" && (!firstName.trim() || !lastName.trim())) {
      setMessage("Enter your first and last name.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (!configured) {
        router.push(nextPath || ROLE_DASHBOARD_PATHS.employee);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
      const result =
        mode === "sign-in"
          ? await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
          : await supabase.auth.signUp({
              email: normalizedEmail,
              password,
              options: {
                data: {
                  role: "employee",
                  full_name: fullName || normalizedEmail.split("@")[0],
                  first_name: firstName.trim() || undefined,
                  last_name: lastName.trim() || undefined,
                  program_name: "Unassigned",
                  program_names: [],
                  setup_required: true,
                  signup_password_set_at: new Date().toISOString(),
                  availability
                },
                emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/setup&flow=signup`
              }
            });

      if (result.error) {
        if (mode === "sign-in" && result.error.code === "email_not_confirmed") {
          const { error: linkError } = await supabase.auth.signInWithOtp({
            email: normalizedEmail,
            options: {
              shouldCreateUser: false,
              emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/setup`
            }
          });
          setMessage(linkError
            ? "We could not send a secure sign-in link. Open your original account setup email or ask an administrator for a new link."
            : "Check your Bright Harbor inbox for a secure sign-in link. Open it to continue setup. After you change your temporary password, you’ll receive a password-change notice and sign in again.");
          return;
        }
        if (mode === "sign-in" && result.error.code === "invalid_credentials") {
          setMessage("Email or password not recognized. If this is your first sign-in, use the temporary password from your administrator. If it still does not work, choose Forgot password.");
          return;
        }
        setMessage(result.error.message);
        return;
      }

      if (mode === "sign-up") {
        if (result.data.session) {
          const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
          if (signOutError) {
            setMessage("Your account was created, but sign-in setup could not finish. Please refresh this page and sign in with your new password.");
            return;
          }
          setMessage("Your account is confirmed. Sign in with the password you created to finish setting up your account.");
        } else {
          setMessage("If Bright Harbor already created your account, do not wait for a new confirmation email. Sign in with your temporary password, or use Forgot password. If you are creating a new account, check your Bright Harbor inbox for its confirmation link, then sign in with the password you created.");
        }
        setMode("sign-in");
        setPassword("");
        return;
      }

      if (result.data.session) {
        await recordLastLogin(supabase);
      }

      if (result.data.user?.user_metadata?.setup_required && !result.data.user.user_metadata.setup_completed_at) {
        router.push("/auth/setup");
        router.refresh();
        return;
      }

      const dashboardPath = await dashboardPathForSignedInUser(
        supabase,
        result.data.user?.id
      );
      router.push(nextPath || dashboardPath);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="panel mx-auto w-full max-w-xl p-6 shadow-soft sm:p-9">
      <div>
        <p className="label">Account access</p>
        <h1 className="mt-3 text-3xl font-semibold text-harbor-midnight sm:text-4xl">
          {mode === "sign-in" ? "Welcome back" : "Create your profile"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-harbor-midnight/70">
          {configured
            ? mode === "sign-in"
              ? "First time with an account Bright Harbor created for you? Sign in with your temporary password. After you choose a private password, you’ll receive a password-change email."
              : "Create an account only if Bright Harbor has not already created one for you. New accounts receive an email confirmation link."
            : "Demo mode is active because Supabase keys are not configured yet."}
        </p>
      </div>

      {mode === "sign-up" && configured ? (
        <div className="mt-6 rounded-xl border border-harbor-sky/20 bg-harbor-mist/70 px-4 py-3 text-sm text-harbor-midnight/75">
          <p className="font-semibold text-harbor-midnight">Already have a Bright Harbor account?</p>
          <p className="mt-1 leading-6">Use Sign in, even if this is your first visit. Signing up again will not set a new password for your existing account.</p>
          <button
            type="button"
            onClick={() => { setMode("sign-in"); setMessage(null); setPassword(""); }}
            className="word-button mt-2 w-fit px-0 py-1 text-sm"
          >
            Sign in with my existing account
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        {mode === "sign-up" ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">First name</span>
                <input
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  className="field mt-1.5"
                  placeholder="Jamie"
                  autoComplete="given-name"
                  required
                />
              </label>
              <label className="block">
                <span className="label">Last name</span>
                <input
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  className="field mt-1.5"
                  placeholder="Rivera"
                  autoComplete="family-name"
                  required
                />
              </label>
            </div>
          </div>
        ) : null}

        <label className="block">
          <span className="label">Email</span>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field mt-1.5"
            placeholder="you@brightharbor.org"
            type="email"
            autoComplete="email"
            required
          />
          {mode === "sign-up" ? (
            <span className="mt-1 block text-xs text-harbor-midnight/60">
              Use your @brightharbor.org email address.
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="label">Password</span>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field mt-1.5"
            placeholder="At least 8 characters"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            required
          />
          {mode === "sign-in" ? (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={isSendingReset || isSubmitting}
              className="word-button mt-2 w-fit px-0 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSendingReset ? "Sending reset link..." : "Forgot password?"}
            </button>
          ) : null}
        </label>

        {mode === "sign-up" ? (
          <details className="rounded-xl border border-harbor-ocean/10 bg-harbor-mist/45 px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-harbor-ocean">Add general availability <span className="font-normal text-harbor-midnight/55">(optional)</span></summary>
            <div className="mt-4"><AvailabilityCheckboxGroup selected={availability} onChange={setAvailability} /></div>
          </details>
        ) : null}

        {message ? (
          <div className="flex gap-2 rounded-lg border border-harbor-sky/20 bg-harbor-mist px-3 py-2 text-sm text-harbor-midnight/70">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-harbor-ocean" aria-hidden="true" />
            <p>{message}</p>
          </div>
        ) : null}

        <button type="submit" disabled={isSubmitting} className="primary-button w-full py-2">
          {mode === "sign-in" ? (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          {isSubmitting
            ? "Working..."
            : mode === "sign-in"
              ? "Login"
              : "Create employee account"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "sign-in" ? "sign-up" : "sign-in");
          setMessage(null);
        }}
        className="ghost-button mt-4 w-full"
      >
        {mode === "sign-in" ? "Need an account? Sign up" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
