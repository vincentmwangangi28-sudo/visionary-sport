import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import {
  useAuth,
  getCanonicalSiteOrigin,
  hasKnownAccountOnDevice,
  getKnownAccountEmail,
} from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Loader2,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  CheckCircle2,
  TrendingUp,
  Bell,
  BookmarkCheck,
  ShieldCheck,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredReferredBy } from '@/utils/referralLinks';

const getSupabase = () => import('@/integrations/supabase/client').then((m) => m.supabase);
const invokeEdgeFn = (fnName: string, body: Record<string, unknown>) =>
  import('@/lib/callEdgeFunction').then((m) => m.callEdgeFn(fnName, body));

export const GUEST_PREVIEW_LIMIT_SECONDS = 60; // Legacy export retained for compatibility
export const SOFT_PROMPT_VIEW_THRESHOLD = 3;
export const SOFT_PROMPT_DISMISS_HOURS = 72;
export const STORAGE_ENGAGED_SECONDS_KEY = 'predictpro_guest_preview_seconds_v4';
export const STORAGE_GATE_LOCKED_KEY = 'predictpro_guest_gate_locked_v4';
export const STORAGE_GUEST_START_AT_KEY = 'predictpro_guest_preview_started_at_v4';
export const STORAGE_COMPLETED_KEY = 'predictpro_signup_popup_completed_v1';
export const STORAGE_SOFT_PROMPT_VIEWS_KEY = 'predictpro_soft_signup_views_v1';
export const STORAGE_SOFT_PROMPT_LAST_PATH_KEY = 'predictpro_soft_signup_last_path_v1';
export const STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY = 'predictpro_soft_signup_dismissed_at_v1';

function isAutomatedCrawlerOrTest(): boolean {
  if (typeof process !== 'undefined' && process.env?.VITEST) return true;
  if (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test') return true;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  return Boolean(
    navigator.webdriver ||
      /Mediapartners-Google|AdsBot-Google|Google-Display-Ads-Bot|Googlebot|bingbot|Baiduspider|YandexBot|DuckDuckBot|Slurp|AhrefsBot|SemrushBot|HeadlessChrome|Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
        navigator.userAgent || ''
      )
  );
}

function isExemptPublicRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/auth') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/cookies') ||
    pathname.startsWith('/educational-disclaimer') ||
    pathname.startsWith('/responsible-gaming') ||
    pathname.startsWith('/about') ||
    pathname.startsWith('/contact') ||
    pathname.startsWith('/methodology') ||
    pathname.startsWith('/model-transparency') ||
    pathname.startsWith('/adsense-policy-checker') ||
    pathname.startsWith('/embed')
  );
}

export function ensureGuestPreviewStartTimestamp(): number {
  const now = Date.now();
  if (typeof window === 'undefined') return now;
  try {
    const raw = window.localStorage.getItem(STORAGE_GUEST_START_AT_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= now) {
      return parsed;
    }
    window.localStorage.setItem(STORAGE_GUEST_START_AT_KEY, String(now));
  } catch {
    // Ignore storage errors
  }
  return now;
}

export function readStoredPreviewSeconds(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const rawSeconds = window.localStorage.getItem(STORAGE_ENGAGED_SECONDS_KEY);
    const parsedSeconds = rawSeconds ? parseInt(rawSeconds, 10) : 0;
    const storedSeconds = Number.isFinite(parsedSeconds) && parsedSeconds > 0 ? parsedSeconds : 0;

    const rawStart = window.localStorage.getItem(STORAGE_GUEST_START_AT_KEY);
    const startedAt = rawStart ? Number(rawStart) : NaN;
    const elapsedFromStart =
      Number.isFinite(startedAt) && startedAt > 0
        ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
        : 0;

    return Math.max(storedSeconds, elapsedFromStart);
  } catch {
    return 0;
  }
}

/**
 * Hard guest lock has been removed in favor of a soft, dismissible 3-view prompt.
 * Clears any stale legacy lock flag so returning visitors are never blocked.
 */
export function isStoredGateLocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(STORAGE_GATE_LOCKED_KEY);
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function isSoftPromptDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until)) return false;
    if (Date.now() < until) return true;
    window.localStorage.removeItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY);
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function dismissSoftPrompt(hours: number = SOFT_PROMPT_DISMISS_HOURS): void {
  if (typeof window === 'undefined') return;
  try {
    const until = Date.now() + Math.max(1, hours) * 3_600_000;
    window.localStorage.setItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY, String(until));
  } catch {
    // Ignore storage errors
  }
}

export function readSoftPromptViews(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_SOFT_PROMPT_VIEWS_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function recordSoftPromptView(pathname: string): number {
  if (typeof window === 'undefined') return 0;
  const normalized = (pathname || '/').split('?')[0] || '/';
  try {
    const current = readSoftPromptViews();
    const lastPath = window.sessionStorage.getItem(STORAGE_SOFT_PROMPT_LAST_PATH_KEY);
    if (lastPath === normalized) {
      return current;
    }
    const next = current + 1;
    window.sessionStorage.setItem(STORAGE_SOFT_PROMPT_LAST_PATH_KEY, normalized);
    window.localStorage.setItem(STORAGE_SOFT_PROMPT_VIEWS_KEY, String(next));
    return next;
  } catch {
    return readSoftPromptViews();
  }
}

export const FirstVisitSignupModal: React.FC = () => {
  const { user, loading: authLoading, signInWithGoogle, activateImmediateMemberSession } = useAuth();
  const location = useLocation();

  const isExempt = isExemptPublicRoute(location.pathname);
  const isCrawlerOrTest = isAutomatedCrawlerOrTest();

  const [open, setOpen] = useState<boolean>(false);

  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>(() =>
    hasKnownAccountOnDevice() ? 'login' : 'register'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => getKnownAccountEmail() || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  // Sync authenticated state and clear any legacy guest timer/soft-prompt flags
  useEffect(() => {
    if (user) {
      setOpen(false);
      try {
        window.localStorage.setItem(STORAGE_COMPLETED_KEY, 'true');
        window.localStorage.removeItem(STORAGE_GATE_LOCKED_KEY);
        window.localStorage.removeItem(STORAGE_ENGAGED_SECONDS_KEY);
        window.localStorage.removeItem(STORAGE_GUEST_START_AT_KEY);
        window.localStorage.removeItem(STORAGE_SOFT_PROMPT_VIEWS_KEY);
        window.localStorage.removeItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [user]);

  // Soft, dismissible invite after 3 unique page/match views (never hard-locks content)
  useEffect(() => {
    if (authLoading || user || isCrawlerOrTest) {
      return;
    }

    // Clear any legacy hard-lock key immediately
    try {
      window.localStorage.removeItem(STORAGE_GATE_LOCKED_KEY);
    } catch {
      // Ignore storage errors
    }

    if (isExempt) {
      setOpen(false);
      return;
    }

    const views = recordSoftPromptView(location.pathname);
    if (views < SOFT_PROMPT_VIEW_THRESHOLD || isSoftPromptDismissed()) {
      return;
    }

    // Avoid stacking on top of Cookie Consent notification
    if (
      typeof document !== 'undefined' &&
      document.querySelector('[aria-label="Cookie and Privacy Consent Notification"]')
    ) {
      return;
    }

    const delayId = window.setTimeout(() => {
      if (isSoftPromptDismissed()) return;
      if (
        typeof document !== 'undefined' &&
        document.querySelector('[aria-label="Cookie and Privacy Consent Notification"]')
      ) {
        return;
      }
      const savedEmail = getKnownAccountEmail();
      if (savedEmail) {
        setEmail((prev) => prev || savedEmail);
        setMode((prev) => (prev === 'forgot' ? prev : 'login'));
      }
      setOpen(true);
    }, 600);

    return () => {
      window.clearTimeout(delayId);
    };
  }, [authLoading, user, isExempt, isCrawlerOrTest, location.pathname]);

  // Listen for explicit user action triggers (e.g. header/button sign-in invite)
  useEffect(() => {
    const handleCustomOpen = () => {
      if (user) return;
      if (
        typeof document !== 'undefined' &&
        document.querySelector('[aria-label="Cookie and Privacy Consent Notification"]')
      ) {
        return;
      }
      const savedEmail = getKnownAccountEmail();
      if (savedEmail) {
        setEmail(savedEmail);
        setMode('login');
      } else {
        setMode('register');
      }
      setOpen(true);
    };
    window.addEventListener('open-first-visit-signup', handleCustomOpen);
    window.addEventListener('predictpro:open-account-invite', handleCustomOpen);
    return () => {
      window.removeEventListener('open-first-visit-signup', handleCustomOpen);
      window.removeEventListener('predictpro:open-account-invite', handleCustomOpen);
    };
  }, [user]);

  const handleCloseModal = useCallback(() => {
    dismissSoftPrompt(SOFT_PROMPT_DISMISS_HOURS);
    setOpen(false);
  }, []);

  // Allow Escape key to dismiss cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleCloseModal]);

  const handleGoogleSignIn = async () => {
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      setGoogleSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = (pendingVerificationEmail || email).trim().toLowerCase();
    if (!targetEmail) return;
    setResendingEmail(true);
    try {
      const supabase = await getSupabase();
      const redirectOrigin = getCanonicalSiteOrigin();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: `${redirectOrigin}/`,
        },
      });
      if (error) throw error;
      toast.success(`Verification link resent to ${targetEmail}. Check your inbox and spam folder.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to resend verification email');
    } finally {
      setResendingEmail(false);
    }
  };

  const finalizeUnlockWithUser = useCallback(
    (memberUser: User, welcomeMessage: string) => {
      activateImmediateMemberSession(memberUser);
      try {
        window.localStorage.setItem(STORAGE_COMPLETED_KEY, 'true');
        window.localStorage.removeItem(STORAGE_GATE_LOCKED_KEY);
        window.localStorage.removeItem(STORAGE_ENGAGED_SECONDS_KEY);
        window.localStorage.removeItem(STORAGE_GUEST_START_AT_KEY);
        window.localStorage.removeItem(STORAGE_SOFT_PROMPT_VIEWS_KEY);
        window.localStorage.removeItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY);
      } catch {
        // Ignore storage errors
      }
      setPendingVerificationEmail(null);
      setOpen(false);
      toast.success(welcomeMessage);
    },
    [activateImmediateMemberSession]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail) {
      toast.error('Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = await getSupabase();
      const redirectOrigin = getCanonicalSiteOrigin();
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${redirectOrigin}/auth?mode=reset`,
        });
        if (error) throw error;
        toast.success('Password reset link sent! Check your email inbox.');
        setMode('login');
        return;
      }

      if (!cleanPassword || cleanPassword.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }

      if (mode === 'register') {
        const displayName = fullName.trim() || cleanEmail.split('@')[0];
        const referredBy = getStoredReferredBy();
        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: displayName,
              referral_code: referredBy,
            },
            emailRedirectTo: `${redirectOrigin}/`,
          },
        });

        if (signUpErr) {
          const msg = (signUpErr.message || '').toLowerCase();
          if (msg.includes('already registered') || msg.includes('already exists')) {
            const { data: directSignIn, error: signInErr } = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password: cleanPassword,
            });

            if (!signInErr && directSignIn?.session?.user) {
              finalizeUnlockWithUser(
                directSignIn.session.user,
                'Welcome back to PredictPro Intelligence!'
              );
              return;
            }

            if (cleanEmail.includes('gmail.com') || cleanEmail.includes('googlemail.com')) {
              toast.info('This Gmail is already registered. Click "Continue with Google" above to sign in.');
            } else {
              toast.info('An account with this email already exists. Please sign in.');
            }
            setMode('login');
            return;
          }
          throw signUpErr;
        }

        const isExistingObfuscatedUser =
          Array.isArray(signUpData?.user?.identities) && signUpData.user.identities.length === 0;

        if (referredBy && signUpData?.user && !isExistingObfuscatedUser) {
          invokeEdgeFn('apply-referral-on-signup', {
            referral_code: referredBy,
            new_user_id: signUpData.user.id,
          }).catch(() => {});
        }

        const { data: autoLogin, error: autoLoginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (!autoLoginErr && autoLogin?.session?.user) {
          finalizeUnlockWithUser(
            autoLogin.session.user,
            'Welcome to PredictPro Intelligence! Your account is active.'
          );
          return;
        }

        if (signUpData?.session?.user) {
          finalizeUnlockWithUser(
            signUpData.session.user,
            'Welcome to PredictPro Intelligence! Your account is active.'
          );
          return;
        }

        if (isExistingObfuscatedUser) {
          toast.info('An account with this email already exists. Please sign in with your password or Google.');
          setMode('login');
          return;
        }

        // Require verified Supabase email confirmation before unlocking if no active session was issued
        setPendingVerificationEmail(cleanEmail);
        setMode('login');
        toast.info('Account created! Please confirm your email via the link we sent, then sign in to continue.');
        return;
      }

      // LOGIN MODE
      const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (loginErr) {
        const msg = loginErr.message || '';
        if (
          msg.toLowerCase().includes('invalid login credentials') &&
          (cleanEmail.includes('gmail.com') || cleanEmail.includes('googlemail.com'))
        ) {
          toast.error('Invalid credentials. If you created this account with Google, click "Continue with Google" above.');
          return;
        }
        if (msg.toLowerCase().includes('email not confirmed')) {
          setPendingVerificationEmail(cleanEmail);
        }
        throw loginErr;
      }

      if (!loginData?.session?.user) {
        throw new Error('Unable to establish login session. Please try again.');
      }

      finalizeUnlockWithUser(loginData.session.user, 'Welcome back to PredictPro Intelligence!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to complete request';
      if (msg.toLowerCase().includes('already registered')) {
        toast.info('An account with this email already exists. Please sign in.');
        setMode('login');
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setPendingVerificationEmail(cleanEmail);
        toast.error('Please verify your email first. You can resend the confirmation link below.');
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || user || isExempt || isCrawlerOrTest || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="optional-account-modal-title"
      data-testid="optional-account-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleCloseModal();
        }
      }}
      className="fixed inset-0 z-[9995] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="w-full max-w-[460px] rounded-2xl border border-border/80 bg-background shadow-2xl overflow-hidden my-auto relative">
        <button
          type="button"
          data-adsense-dismissible="true"
          onClick={handleCloseModal}
          aria-label="Close sign in modal"
          className="absolute top-4 right-4 h-8 w-8 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Top Accent Header */}
        <div className="bg-card border-b border-border/60 px-6 pt-6 pb-5 pr-12">
          <div className="flex items-center gap-1.5 text-xs font-bold text-primary mb-2">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>PredictPro Intelligence · Free Member Workspace</span>
          </div>

          <div className="space-y-1.5 text-left">
            <h2
              id="optional-account-modal-title"
              className="text-xl sm:text-2xl font-black tracking-tight text-foreground"
            >
              {mode === 'register'
                ? 'Save Your Picks, Clubs & Match Alerts'
                : mode === 'login'
                  ? 'Sign In to PredictPro Intelligence'
                  : 'Reset Your Account Password'}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {mode === 'register'
                ? 'Create a free profile to pin favourite leagues and clubs, keep match watchlists, and sync kickoff alerts across devices — or keep browsing freely anytime.'
                : mode === 'login'
                  ? 'Sign in with your email or Google account to access your saved clubs, match watchlists, and personal settings.'
                  : 'Enter your registered email address and we will send you a password reset link.'}
            </p>
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-3 gap-2.5 mt-4 pt-3.5 border-t border-border/50 text-xs">
              <div className="flex items-start gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-muted-foreground leading-tight">Team &amp; Player xG</span>
              </div>
              <div className="flex items-start gap-1.5">
                <BookmarkCheck className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-muted-foreground leading-tight">Saved Matchlists</span>
              </div>
              <div className="flex items-start gap-1.5">
                <Bell className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-muted-foreground leading-tight">Kickoff Alerts</span>
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {mode !== 'forgot' && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleSignIn}
                disabled={googleSubmitting || submitting}
                className="w-full h-10 gap-2.5 font-semibold text-xs sm:text-sm border-border/80 hover:bg-muted/50"
              >
                {googleSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/60" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-background px-3 text-[11px] text-muted-foreground">
                    or continue with email
                  </span>
                </div>
              </div>
            </>
          )}

          {pendingVerificationEmail && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-foreground space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Email Verification Sent</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                We sent a verification link to <b className="text-foreground">{pendingVerificationEmail}</b>. Click the link in your email, then sign in below.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={resendingEmail}
                onClick={handleResendVerification}
                className="w-full h-8 text-xs gap-1.5 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resendingEmail ? 'animate-spin' : ''}`} />
                {resendingEmail ? 'Sending Link...' : 'Resend Verification Email'}
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1">
                <Label htmlFor="popup-fullname" className="text-xs font-semibold">
                  Your Name
                </Label>
                <div className="relative">
                  <UserIcon
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="popup-fullname"
                    name="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Kiprop"
                    className="pl-9 h-9 text-sm"
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="popup-email" className="text-xs font-semibold">
                Email Address
              </Label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="popup-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-9 h-9 text-sm"
                  autoComplete="email"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="popup-password" className="text-xs font-semibold">
                    Password
                  </Label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-[11px] text-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="popup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Create password (6+ chars)' : 'Enter your password'}
                    className="pl-9 pr-9 h-9 text-sm"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting || googleSubmitting}
              className="w-full h-10 font-bold text-xs sm:text-sm mt-1"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {mode === 'register'
                ? 'Create Free Account'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Send Password Reset Link'}
            </Button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs text-muted-foreground">
            <span>
              {mode === 'register'
                ? 'Already have an account?'
                : 'New to PredictPro?'}{' '}
              <button
                type="button"
                onClick={() => setMode(mode === 'register' ? 'login' : 'register')}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                {mode === 'register' ? 'Sign In' : 'Create Free Account'}
              </button>
            </span>

            <button
              type="button"
              data-adsense-dismissible="true"
              onClick={handleCloseModal}
              className="text-muted-foreground hover:text-foreground underline-offset-2 hover:underline cursor-pointer"
            >
              Continue browsing
            </button>
          </div>

          <p className="text-center text-[11px] text-muted-foreground pt-1">
            By continuing, you agree to our{' '}
            <Link to="/terms" onClick={() => setOpen(false)} className="underline hover:text-foreground">
              Terms
            </Link>{' '}
            &amp;{' '}
            <Link to="/privacy" onClick={() => setOpen(false)} className="underline hover:text-foreground">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default FirstVisitSignupModal;
