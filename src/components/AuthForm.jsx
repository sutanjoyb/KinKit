import { useMemo, useState, useRef } from "react";
import { FiArrowLeft, FiEye, FiEyeOff } from "react-icons/fi";
import { LuSprout } from "react-icons/lu";
import gsap from "gsap";
import { supabase } from "../lib/supabaseClient";

const MODES = {
  SIGN_IN: "sign_in",
  SIGN_UP: "sign_up",
  FORGOT: "forgot",
};

const AUTH_PHOTO =
  "https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=1000&q=85";

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (!password) return { score: 0, label: "", color: "bg-[#E2DDD3]" };
  if (score <= 1) return { score, label: "Weak", color: "bg-[#C24A3A]" };
  if (score === 2) return { score, label: "Fair", color: "bg-[#D48C3B]" };
  if (score === 3) return { score, label: "Good", color: "bg-[#5B7062]" };
  return { score, label: "Strong", color: "bg-[#1F3A2C]" };
}

function mapAuthError(error) {
  const msg = error?.message || "Something went wrong. Please try again.";

  if (msg.includes("Invalid login credentials")) {
    return "That email or password doesn't match our records.";
  }

  if (msg.includes("User already registered")) {
    return "Looks like you already have an account with this email.";
  }

  if (msg.includes("Email not confirmed")) {
    return "Check your inbox to confirm your email before signing in.";
  }

  return msg;
}

export default function AuthForm({ onSuccess }) {
  const [mode, setMode] = useState(MODES.SIGN_IN);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isAnimating, setIsAnimating] = useState(false);

  const formContentRef = useRef(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  function switchMode(nextMode) {
    if (nextMode === mode || isAnimating || submitting) return;

    const currentContent = formContentRef.current;

    if (!currentContent) {
      setMode(nextMode);
      return;
    }

    setIsAnimating(true);

    // Direction determines the slide animation.
    const direction =
      nextMode === MODES.SIGN_UP || nextMode === MODES.FORGOT ? 1 : -1;

    // Exit current content.
    gsap.to(currentContent, {
      x: direction > 0 ? -32 : 32,
      opacity: 0,
      duration: 0.22,
      ease: "power2.in",

      onComplete: () => {
        setMode(nextMode);
        setErrorMsg("");
        setMessage("");
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);

        // Wait until React renders the new form.
        requestAnimationFrame(() => {
          if (!formContentRef.current) {
            setIsAnimating(false);
            return;
          }

          // Enter new content.
          gsap.fromTo(
            formContentRef.current,
            {
              x: direction > 0 ? 32 : -32,
              opacity: 0,
            },
            {
              x: 0,
              opacity: 1,
              duration: 0.45,
              ease: "power3.out",
              clearProps: "transform,opacity",
              onComplete: () => {
                setIsAnimating(false);
              },
            },
          );
        });
      },
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (mode === MODES.SIGN_UP) {
      if (fullName.trim().length < 2) {
        setErrorMsg("Please enter your name so neighbours know who you are.");
        return;
      }

      if (password.length < 8) {
        setErrorMsg("Password should be at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setErrorMsg("Those two passwords don't match.");
        return;
      }
    }

    setSubmitting(true);

    try {
      if (mode === MODES.SIGN_UP) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) {
          setErrorMsg(mapAuthError(error));
        } else if (data.session) {
          setMessage("Welcome to KinKit. You're all set.");
          onSuccess?.();
        } else {
          setMessage(
            "Almost there — check your inbox for a link to verify your email.",
          );
        }
      } else if (mode === MODES.SIGN_IN) {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMsg(mapAuthError(error));
        } else {
          setMessage("Welcome back!");
          onSuccess?.();
        }
      } else if (mode === MODES.FORGOT) {
        const { error } = await supabase.auth.resetPasswordForEmail(
          cleanEmail,
          {
            redirectTo: `${window.location.origin}/reset-password`,
          },
        );

        if (error) {
          setErrorMsg(mapAuthError(error));
        } else {
          setMessage(
            "If that email is registered, a reset link is on its way.",
          );
        }
      }
    } catch (error) {
      setErrorMsg(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full overflow-hidden rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl grid grid-cols-1 md:grid-cols-12 animate-modal-in">
      {/* LEFT IMAGE PANEL */}
      <div className="relative hidden md:flex md:col-span-5 flex-col justify-between p-9 text-white overflow-hidden">
        <img
          src={AUTH_PHOTO}
          alt="Well-organized workshop tools"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#16221B]/90 via-[#16221B]/45 to-[#16221B]/30" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#FAF8F4] text-[#1B2A22] flex items-center justify-center">
            <LuSprout className="h-4.5 w-4.5" />
          </div>

          <span className="font-serif text-xl font-medium tracking-tight">
            KinKit
          </span>
        </div>

        <div className="relative z-10">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#E2DDD3]">
            Neighbourhood library
          </p>

          <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-normal">
            Things work better when they stay{" "}
            <span className="italic text-[#E8C4B5]">in use.</span>
          </h2>

          <p className="mt-4 text-sm leading-6 text-[#E2DDD3]/90">
            Borrow a drill for the afternoon, pass along a tent for the weekend,
            and get to know the people on your block.
          </p>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="md:col-span-7 flex flex-col justify-center px-7 py-10 sm:px-12 lg:px-14">
        {/* MOBILE LOGO */}
        <div className="mb-8 flex items-center gap-2.5 md:hidden">
          <div className="h-8 w-8 rounded-full bg-[#1B2A22] text-[#FAF8F4] flex items-center justify-center">
            <LuSprout className="h-4 w-4" />
          </div>

          <span className="font-serif text-lg font-medium text-[#1B2A22]">
            KinKit
          </span>
        </div>

        {/* TABS - STAY STATIONARY */}
        {mode !== MODES.FORGOT && (
          <div className="mb-8 flex gap-6 border-b border-[#E2DDD3]">
            <button
              type="button"
              onClick={() => switchMode(MODES.SIGN_IN)}
              disabled={isAnimating || submitting}
              className={`relative pb-3 text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${
                mode === MODES.SIGN_IN
                  ? "text-[#1B2A22]"
                  : "text-[#8A857B] hover:text-[#1B2A22]"
              }`}
            >
              Sign in
              <span
                className={`absolute bottom-[-1px] left-0 h-[2px] w-full bg-[#B85D3B] transition-transform duration-300 origin-left ${
                  mode === MODES.SIGN_IN ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => switchMode(MODES.SIGN_UP)}
              disabled={isAnimating || submitting}
              className={`relative pb-3 text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${
                mode === MODES.SIGN_UP
                  ? "text-[#1B2A22]"
                  : "text-[#8A857B] hover:text-[#1B2A22]"
              }`}
            >
              Create account
              <span
                className={`absolute bottom-[-1px] left-0 h-[2px] w-full bg-[#B85D3B] transition-transform duration-300 origin-left ${
                  mode === MODES.SIGN_UP ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>
          </div>
        )}

        {/* ANIMATED FORM CONTENT */}
        <div ref={formContentRef}>
          {/* HEADING */}
          <div className="mb-7">
            <h3 className="font-serif text-3xl font-medium tracking-tight text-[#1B2A22]">
              {mode === MODES.SIGN_IN && "Good to see you again."}
              {mode === MODES.SIGN_UP && "Pull up a chair."}
              {mode === MODES.FORGOT && "Reset your password."}
            </h3>

            <p className="mt-2 text-sm text-[#6B675E]">
              {mode === MODES.SIGN_IN &&
                "Sign in to check your requests or list something new."}

              {mode === MODES.SIGN_UP &&
                "Create a free account to borrow and lend with your street."}

              {mode === MODES.FORGOT &&
                "Drop your email below and we'll send you a reset link."}
            </p>
          </div>

          {/* ERROR MESSAGE */}
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#E6B8AE] bg-[#FDF2EF] px-4 py-3 text-sm text-[#9A3A28]"
            >
              {errorMsg}
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {message && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#C6D5CA] bg-[#EFF4F0] px-4 py-3 text-sm text-[#244230]"
            >
              {message}
            </div>
          )}

          {/* AUTH FORM */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* FULL NAME */}
            {mode === MODES.SIGN_UP && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A564E]">
                  Full name
                </label>

                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Arjun Baruah"
                  className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-3 text-sm text-[#1B2A22] placeholder:text-[#ABA59A] outline-none transition focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
                />
              </div>
            )}

            {/* EMAIL */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A564E]">
                Email
              </label>

              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-3 text-sm text-[#1B2A22] placeholder:text-[#ABA59A] outline-none transition focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
              />
            </div>

            {/* PASSWORD */}
            {mode !== MODES.FORGOT && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#5A564E]">
                    Password
                  </label>

                  {mode === MODES.SIGN_IN && (
                    <button
                      type="button"
                      onClick={() => switchMode(MODES.FORGOT)}
                      disabled={isAnimating || submitting}
                      className="text-xs font-medium text-[#B85D3B] hover:text-[#964629] transition cursor-pointer"
                    >
                      Forgot?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={
                      mode === MODES.SIGN_UP
                        ? "new-password"
                        : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-3 pr-12 text-sm text-[#1B2A22] placeholder:text-[#ABA59A] outline-none transition focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 flex items-center px-4 text-[#7D786E] hover:text-[#1B2A22] transition cursor-pointer"
                  >
                    {showPassword ? (
                      <FiEyeOff className="h-4 w-4" />
                    ) : (
                      <FiEye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* PASSWORD STRENGTH */}
                {mode === MODES.SIGN_UP && password && (
                  <div className="mt-2.5">
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                            strength.score >= level
                              ? strength.color
                              : "bg-[#E2DDD3]"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-1.5 text-xs text-[#6B675E]">
                      Strength:{" "}
                      <span className="font-semibold text-[#1B2A22]">
                        {strength.label}
                      </span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* CONFIRM PASSWORD */}
            {mode === MODES.SIGN_UP && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A564E]">
                  Confirm password
                </label>

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-3 text-sm text-[#1B2A22] placeholder:text-[#ABA59A] outline-none transition focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
                />
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={submitting || isAnimating}
              className="mt-2 w-full rounded-xl bg-[#1B2A22] px-5 py-3.5 text-sm font-semibold text-[#FAF8F4] transition hover:bg-[#2A3F33] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "One moment..."
                : mode === MODES.SIGN_IN
                  ? "Sign in"
                  : mode === MODES.SIGN_UP
                    ? "Join KinKit"
                    : "Send reset link"}
            </button>
          </form>

          {/* FORGOT PASSWORD BACK BUTTON */}
          {mode === MODES.FORGOT && (
            <button
              type="button"
              onClick={() => switchMode(MODES.SIGN_IN)}
              disabled={isAnimating || submitting}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#5B7062] hover:text-[#1B2A22] transition cursor-pointer"
            >
              <FiArrowLeft className="h-4 w-4" />
              Back to sign in
            </button>
          )}

          {/* BOTTOM NAVIGATION */}
          {mode !== MODES.FORGOT && (
            <p className="mt-7 text-center text-sm text-[#6B675E]">
              {mode === MODES.SIGN_IN
                ? "New on the street?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                disabled={isAnimating || submitting}
                onClick={() =>
                  switchMode(
                    mode === MODES.SIGN_IN ? MODES.SIGN_UP : MODES.SIGN_IN,
                  )
                }
                className="font-semibold text-[#B85D3B] hover:text-[#964629] transition cursor-pointer"
              >
                {mode === MODES.SIGN_IN ? "Create one" : "Sign in"}
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
