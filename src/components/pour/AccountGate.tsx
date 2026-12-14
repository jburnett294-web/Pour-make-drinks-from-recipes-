import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import {
  bootstrap,
  cloudUser,
  requestPasswordReset,
  resetPassword,
  signIn,
  signUp,
  startSync,
  type CloudUser,
} from "@/lib/cloud";

type Mode = "signin" | "signup" | "reset";
type ResetStep = "email" | "code";

/**
 * The door to Pour. A person signs in once, and both phones show the same bar.
 * "Use without an account" keeps the old local-only app working.
 */
export function AccountGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<CloudUser | null>(() => cloudUser());
  const [offline, setOffline] = useState(false);
  const [guest, setGuest] = useState(false);
  const [mode, setMode] = useState<Mode>("signin");
  const [resetStep, setResetStep] = useState<ResetStep>("email");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    void bootstrap().then((result) => {
      if (!alive) return;
      setUser(result.user);
      setOffline(result.offline);
      setReady(true);
      if (result.user) startSync();
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (mode === "signup") nameRef.current?.focus();
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [mode, resetStep]);

  // The button counts down so a person does not ask for a second email too soon.
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const openReset = () => {
    setMode("reset");
    setResetStep("email");
    setError("");
    setNotice("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setResendIn(0);
  };

  const backToSignIn = () => {
    setMode("signin");
    setResetStep("email");
    setError("");
    setNotice("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setResendIn(0);
  };

  const changeEmail = () => {
    setResetStep("email");
    setError("");
    setNotice("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setResendIn(0);
  };

  const sendReset = async (): Promise<boolean> => {
    const result = await requestPasswordReset(email);
    if (!result.ok) {
      setError(result.message);
      return false;
    }
    setNotice(result.value.message);
    setResendIn(60);
    return true;
  };

  const resend = async () => {
    if (busy || resendIn > 0) return;
    setError("");
    setBusy(true);
    await sendReset();
    setBusy(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (mode !== "reset") setNotice("");
    setBusy(true);

    if (mode === "reset") {
      if (resetStep === "email") {
        const sent = await sendReset();
        if (sent) setResetStep("code");
        setBusy(false);
        return;
      }
      if (!/^\d{6}$/.test(code)) {
        setError("Enter the 6-digit code from the email.");
        setBusy(false);
        return;
      }
      if (password.length < 8) {
        setError("Use at least 8 characters.");
        setBusy(false);
        return;
      }
      if (password !== confirmPassword) {
        setError("The new passwords do not match.");
        setBusy(false);
        return;
      }
      const result = await resetPassword(email, code, password);
      if (!result.ok) {
        setError(result.message);
        setBusy(false);
        return;
      }
      setNotice(result.value.message);
      setMode("signin");
      setResetStep("email");
      setCode("");
      setPassword("");
      setConfirmPassword("");
      setResendIn(0);
      setBusy(false);
      return;
    }

    const result =
      mode === "signin"
        ? await signIn(email, password)
        : await signUp(name, handle, email, password);
    if (!result.ok) {
      setError(result.message);
      setBusy(false);
      return;
    }
    const next = await bootstrap();
    setUser(next.user);
    setOffline(next.offline);
    setBusy(false);
    if (next.user) startSync();
  };

  if (!ready) {
    return (
      <div className="pour-account" aria-busy="true">
        <div className="pour-account-card pour-account-wait">
          <p className="pour-account-mark">Pour</p>
          <p>Opening the bar…</p>
        </div>
      </div>
    );
  }

  if (user || guest) return <>{children}</>;

  const title =
    mode === "signin"
      ? "Welcome back"
      : mode === "signup"
        ? "Make your profile"
        : resetStep === "email"
          ? "Reset your password"
          : "Enter your code";
  const lede =
    mode === "signin"
      ? "Sign in to keep your drinks and your profile on both phones."
      : mode === "signup"
        ? "Two phones, one bar. Pick a name and a handle your partner can find."
        : resetStep === "email"
          ? "We will email you a 6-digit security code."
          : "Check your email, then pick a new password.";
  const submitLabel =
    mode === "reset"
      ? resetStep === "email"
        ? "Send security code"
        : "Change password"
      : mode === "signin"
        ? "Sign in"
        : "Create account";

  return (
    <div className="pour-account">
      <div className="pour-account-card">
        <p className="pour-account-mark">Pour</p>
        <h1>{title}</h1>
        <p className="pour-account-lede">{lede}</p>

        {offline ? (
          <p className="pour-account-error" role="alert">
            The server did not answer. Check your connection, or use the app without an account.
          </p>
        ) : null}

        {notice ? (
          <p className="pour-account-notice" role="status">
            {notice}
          </p>
        ) : null}

        <form className="pour-account-form" onSubmit={submit}>
          {mode === "signup" ? (
            <>
              <label htmlFor="pour-name">Your name</label>
              <input
                id="pour-name"
                ref={nameRef}
                value={name}
                autoComplete="name"
                maxLength={40}
                onChange={(event) => setName(event.target.value)}
                required
              />

              <label htmlFor="pour-handle">Your handle</label>
              <div className="pour-handle-field">
                <span aria-hidden="true">@</span>
                <input
                  id="pour-handle"
                  value={handle}
                  autoCapitalize="none"
                  autoComplete="username"
                  spellCheck={false}
                  maxLength={20}
                  placeholder="your_name"
                  onChange={(event) =>
                    setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                  }
                  required
                />
              </div>
              <p className="pour-account-hint">
                Your handle is how your partner finds your drinks. Use 3 to 20 letters, numbers or
                underscores.
              </p>
            </>
          ) : null}

          {mode === "reset" ? (
            resetStep === "email" ? (
              <>
                <label htmlFor="pour-email">Email</label>
                <input
                  id="pour-email"
                  type="email"
                  value={email}
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </>
            ) : (
              <>
                <p className="pour-account-hint pour-account-sent">
                  Code sent to <strong>{email}</strong>. Check your spam folder if it is missing.
                </p>

                <label htmlFor="pour-code">Security code</label>
                <input
                  id="pour-code"
                  className="pour-account-code"
                  value={code}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="000000"
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />

                <label htmlFor="pour-new-password">New password</label>
                <div className="pour-account-password-field">
                  <input
                    id="pour-new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={200}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="pour-account-password-toggle"
                    aria-label={showPassword ? "Hide new password" : "Show new password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                <label htmlFor="pour-confirm-password">Confirm new password</label>
                <div className="pour-account-password-field">
                  <input
                    id="pour-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={200}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="pour-account-password-toggle"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword((shown) => !shown)}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="pour-account-hint">Use at least 8 characters.</p>

                <div className="pour-account-reset-actions">
                  <button
                    type="button"
                    className="pour-account-link"
                    onClick={resend}
                    disabled={busy || resendIn > 0}
                  >
                    {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
                  </button>
                  <button type="button" className="pour-account-link" onClick={changeEmail}>
                    Use a different email
                  </button>
                </div>
              </>
            )
          ) : (
            <>
              <label htmlFor="pour-email">Email</label>
              <input
                id="pour-email"
                type="email"
                value={email}
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              {mode === "signin" ? (
                <div className="pour-account-password-row">
                  <label htmlFor="pour-password">Password</label>
                  <button
                    type="button"
                    className="pour-account-forgot"
                    onClick={openReset}
                  >
                    Forgot password?
                  </button>
                </div>
              ) : (
                <label htmlFor="pour-password">Password</label>
              )}
              <div className="pour-account-password-field">
                <input
                  id="pour-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  minLength={8}
                  maxLength={200}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="pour-account-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((shown) => !shown)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {mode === "signup" ? (
                <p className="pour-account-hint">Use at least 8 characters.</p>
              ) : null}
            </>
          )}

          {error ? (
            <p className="pour-account-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="pour-account-submit" disabled={busy}>
            {busy ? "One moment…" : submitLabel}
          </button>
        </form>

        <button
          type="button"
          className="pour-account-switch"
          onClick={() => {
            if (mode === "reset") {
              backToSignIn();
              return;
            }
            setError("");
            setNotice("");
            setMode(mode === "signin" ? "signup" : "signin");
          }}
        >
          {mode === "reset"
            ? "Back to sign in"
            : mode === "signin"
              ? "New here? Make a profile"
              : "I already have an account"}
        </button>

        {mode !== "reset" ? (
          <button type="button" className="pour-account-skip" onClick={() => setGuest(true)}>
            Use without an account
          </button>
        ) : null}
      </div>
    </div>
  );
}
