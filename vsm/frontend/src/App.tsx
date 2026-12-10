import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { BriefcaseBusiness, LogOut, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase } from "./lib/supabase";

type ConsultantSession = {
  identity: {
    display_name: string | null;
    email: string;
  };
  is_consultant: boolean;
  can_invite_consultants: boolean;
  setup_available: boolean;
};

type SetupStatus = {
  available: boolean;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

export default function App() {
  const { t } = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [consultant, setConsultant] = useState<ConsultantSession | null>(null);
  const [setupAvailable, setSetupAvailable] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapCode, setBootstrapCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const initialSessionResolved = useRef(false);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setLoading(false);
      setError(t("app.configurationMissing"));
      return;
    }

    void fetch(`${apiBaseUrl}/api/consultant/setup-status`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("setup_status_unavailable");
        }
        return (await response.json()) as SetupStatus;
      })
      .then((result) => {
        if (active) {
          setSetupAvailable(result.available);
          if (!result.available) {
            setMode("signin");
          }
        }
      })
      .catch(() => {
        if (active) {
          setError(t("app.connectionError"));
        }
      });

    void supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) {
          return;
        }
        if (initialSessionResolved.current) {
          return;
        }
        initialSessionResolved.current = true;
        if (sessionError) {
          setError(t("app.sessionError"));
          setLoading(false);
          return;
        }
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError(t("app.sessionError"));
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      initialSessionResolved.current = true;
      setSession(nextSession);
      setLoading(false);
      setError("");
      setNotice("");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [t]);

  useEffect(() => {
    if (!session) {
      setConsultant(null);
      return;
    }

    let active = true;
    void fetch(`${apiBaseUrl}/api/session`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("session_unavailable");
        }
        return (await response.json()) as ConsultantSession;
      })
      .then((result) => {
        if (active) {
          setConsultant(result);
          setSetupAvailable(result.setup_available);
        }
      })
      .catch(() => {
        if (active) {
          setError(t("app.sessionError"));
        }
      });

    return () => {
      active = false;
    };
  }, [session, t]);

  async function handleAuthentication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(t("app.configurationMissing"));
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signup" && setupAvailable) {
        const { data, error: signupError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name } },
        });
        if (signupError) {
          throw signupError;
        }
        if (!data.session) {
          setNotice(t("app.confirmEmail"));
        } else {
          initialSessionResolved.current = true;
          setSession(data.session);
          setName("");
          setPassword("");
        }
      } else {
        const { data, error: signinError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signinError) {
          throw signinError;
        }
        initialSessionResolved.current = true;
        setSession(data.session);
        setPassword("");
      }
    } catch {
      setError(t("app.authenticationError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInitialSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) {
      setError(t("app.sessionError"));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/consultant/initial`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bootstrap_code: bootstrapCode }),
      });
      if (!response.ok) {
        if (response.status === 403) {
          setError(t("app.invalidSetupCode"));
          return;
        }
        if (response.status === 409) {
          setError(t("app.setupAlreadyCompleted"));
          setSetupAvailable(false);
          return;
        }
        throw new Error("initial_setup_failed");
      }

      setBootstrapCode("");
      const refreshed = await fetch(`${apiBaseUrl}/api/session`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!refreshed.ok) {
        throw new Error("session_refresh_failed");
      }
      const updatedSession = (await refreshed.json()) as ConsultantSession;
      setConsultant(updatedSession);
      setSetupAvailable(updatedSession.setup_available);
    } catch {
      setError(t("app.setupError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) {
      return;
    }
    setSubmitting(true);
    const { error: signoutError } = await supabase.auth.signOut();
    if (signoutError) {
      setError(t("app.signoutError"));
    } else {
      setSession(null);
      setConsultant(null);
      setPassword("");
    }
    setSubmitting(false);
  }

  const isSignup = mode === "signup" && setupAvailable === true;
  const showAuth = !loading && !session;
  const showInitialSetup =
    !loading && session && consultant && !consultant.is_consultant && consultant.setup_available;
  const showSetupClosed =
    !loading && session && consultant && !consultant.is_consultant && !consultant.setup_available;

  return (
    <main className="min-h-screen bg-[#f4f6f7] px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col">
        <header className="mb-12 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-800 text-white">
            <BriefcaseBusiness aria-hidden="true" size={22} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-teal-800">VSM</p>
            <h1 className="text-xl font-semibold">{t("app.title")}</h1>
          </div>
        </header>

        <section className="grid flex-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-xl">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
              {t("app.eyebrow")}
            </p>
            <h2 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {t("app.headline")}
            </h2>
            <p className="mt-6 text-lg leading-8 text-slate-600">{t("app.description")}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)] sm:p-8">
            {loading && (
              <p role="status" className="text-slate-600">
                {t("app.loading")}
              </p>
            )}
            {!loading && session && !consultant && !error && (
              <p role="status" className="text-slate-600">
                {t("app.loading")}
              </p>
            )}

            {showAuth && (
              <>
                <h2 className="text-2xl font-semibold">
                  {isSignup ? t("app.createAccount") : t("app.signIn")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {isSignup ? t("app.signupDescription") : t("app.signinDescription")}
                </p>
                <form className="mt-6 space-y-4" onSubmit={handleAuthentication}>
                  {isSignup && (
                    <label className="block text-sm font-medium">
                      {t("app.name")}
                      <input
                        autoComplete="name"
                        className="form-input mt-2"
                        onChange={(event) => setName(event.target.value)}
                        required
                        value={name}
                      />
                    </label>
                  )}
                  <label className="block text-sm font-medium">
                    {t("app.email")}
                    <input
                      autoComplete="email"
                      className="form-input mt-2"
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      type="email"
                      value={email}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    {t("app.password")}
                    <input
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      className="form-input mt-2"
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type="password"
                      value={password}
                    />
                  </label>
                  <button className="primary-button w-full" disabled={submitting} type="submit">
                    {submitting
                      ? t("app.working")
                      : isSignup
                        ? t("app.createAccount")
                        : t("app.signIn")}
                  </button>
                </form>
                {setupAvailable === true && (
                  <p className="mt-5 text-center text-sm text-slate-600">
                    {isSignup ? t("app.haveAccount") : t("app.needAccount")}{" "}
                    <button
                      className="font-semibold text-teal-800 underline-offset-4 hover:underline"
                      onClick={() => setMode(isSignup ? "signin" : "signup")}
                      type="button"
                    >
                      {isSignup ? t("app.signIn") : t("app.createAccount")}
                    </button>
                  </p>
                )}
              </>
            )}

            {showInitialSetup && (
              <>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                  <ShieldCheck aria-hidden="true" size={23} />
                </div>
                <h2 className="text-2xl font-semibold">{t("app.setupTitle")}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {t("app.setupDescription")}
                </p>
                <form className="mt-6 space-y-4" onSubmit={handleInitialSetup}>
                  <label className="block text-sm font-medium">
                    {t("app.setupCode")}
                    <input
                      autoComplete="off"
                      className="form-input mt-2"
                      onChange={(event) => setBootstrapCode(event.target.value)}
                      required
                      type="password"
                      value={bootstrapCode}
                    />
                  </label>
                  <button className="primary-button w-full" disabled={submitting} type="submit">
                    {submitting ? t("app.working") : t("app.configureConsultancy")}
                  </button>
                </form>
              </>
            )}

            {showSetupClosed && (
              <>
                <h2 className="text-2xl font-semibold">{t("app.setupClosedTitle")}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {t("app.setupClosedDescription")}
                </p>
                <button
                  className="primary-button mt-6 w-full"
                  disabled={submitting}
                  onClick={handleSignOut}
                  type="button"
                >
                  {t("app.signOut")}
                </button>
              </>
            )}

            {!loading && session && consultant?.is_consultant && (
              <>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                  <ShieldCheck aria-hidden="true" size={23} />
                </div>
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-teal-800">
                  {t("app.consultancy")}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {t("app.consultancyArea")}
                </h2>
                <p className="mt-2 text-slate-600">
                  {consultant.identity.display_name || consultant.identity.email}
                </p>
                <div className="mt-6 rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
                  {consultant.can_invite_consultants
                    ? t("app.invitePermission")
                    : t("app.noInvitePermission")}
                </div>
                <button
                  className="secondary-button mt-6 w-full"
                  disabled={submitting}
                  onClick={handleSignOut}
                  type="button"
                >
                  <LogOut aria-hidden="true" size={17} />
                  {t("app.signOut")}
                </button>
              </>
            )}

            {error && (
              <p className="mt-5 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="mt-5 rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-900" role="status">
                {notice}
              </p>
            )}
          </div>
        </section>
        <footer className="mt-12 border-t border-slate-200 pt-5 text-sm text-slate-500">
          {t("app.localEnvironment")}
        </footer>
      </div>
    </main>
  );
}
