import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  useAuth,
  syncUserProfileActivity,
  getCanonicalSiteOrigin,
  hasKnownAccountOnDevice,
  getKnownAccountEmail,
  savePersistedMemberUser,
} from '@/hooks/useAuth';
import { triggerPWAInstallFlow, usePWAInstall } from '@/hooks/usePWAInstall';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Zap,
  ArrowLeft,
  Gift,
  CheckCircle2,
  RefreshCw,
  Wrench,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import { callEdgeFn } from '@/lib/callEdgeFunction';
import { getStoredReferredBy } from '@/utils/referralLinks';

type Mode = 'login' | 'register' | 'forgot';

export default function Auth() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, signInWithGoogle, exchangeOAuthCode } = useAuth();
  const { isInstalled } = usePWAInstall();
  const knownAccount = hasKnownAccountOnDevice();
  const requestedMode = params.get('mode') as Mode | null;
  const [mode, setMode] = useState<Mode>(() => {
    if (requestedMode === 'forgot') return 'forgot';
    if (knownAccount) return 'login';
    return requestedMode || 'login';
  });
  const [email, setEmail] = useState(() => getKnownAccountEmail() || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [googleAccountDetected, setGoogleAccountDetected] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  // Recovery helper for users redirected to typo domain `https://predicpro.guru/?code=...`
  const [showRedirectRecovery, setShowRedirectRecovery] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [exchangingCode, setExchangingCode] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Redirect if already logged in
  useEffect(() => { if (user) navigate('/'); }, [user, navigate]);

  // Auto-exchange if ?code= was passed directly to /auth?code=...
  useEffect(() => {
    const codeParam = params.get('code');
    if (codeParam && !user) {
      setExchangingCode(true);
      exchangeOAuthCode(codeParam).finally(() => setExchangingCode(false));
    }
  }, [params, user, exchangeOAuthCode]);

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try { await signInWithGoogle(); }
    catch { setGoogleLoading(false); }
  };

  const handleCompleteRecoveryCode = async () => {
    if (!recoveryInput.trim()) {
      toast.error('Paste the predicpro.guru/?code=... URL or code first');
      return;
    }
    setExchangingCode(true);
    try {
      await exchangeOAuthCode(recoveryInput);
    } finally {
      setExchangingCode(false);
    }
  };

  const handleCopyConfigValue = (label: string, val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val).then(() => {
        setCopiedField(label);
        toast.success(`Copied ${label} to clipboard`);
        setTimeout(() => setCopiedField(null), 2000);
      }).catch(() => {});
    }
  };

  const isGmailAddress = (addr?: string | null) => {
    const lower = String(addr || '').trim().toLowerCase();
    return lower.endsWith('@gmail.com') || lower.endsWith('@googlemail.com');
  };

  const handleResendVerification = async () => {
    const targetEmail = (pendingVerificationEmail || email).trim().toLowerCase();
    if (!targetEmail) return;
    setResendingEmail(true);
    try {
      const redirectOrigin = getCanonicalSiteOrigin();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: `${redirectOrigin}/`,
        },
      });
      if (error) throw error;
      toast.success(`Verification email resent to ${targetEmail}. Please check your inbox and spam folder.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resend verification email';
      toast.error(msg);
    } finally {
      setResendingEmail(false);
    }
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail) {
      toast.error('Please enter your email address');
      return;
    }

    // Basic email format check to prevent Supabase 400 validation error
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      toast.error('Please enter a valid email address (e.g. name@gmail.com)');
      return;
    }

    setLoading(true);
    setGoogleAccountDetected(false);

    try {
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

      if (mode === 'register') {
        if (!cleanPassword || cleanPassword.length < 6) {
          toast.error('Password must be at least 6 characters');
          return;
        }

        const refCode = (params.get('ref') || '').trim().toUpperCase() || getStoredReferredBy();
        const displayName = fullName.trim() || cleanEmail.split('@')[0];

        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: displayName,
              referral_code: refCode || undefined,
            },
            emailRedirectTo: `${redirectOrigin}/`,
          },
        });

        if (signUpErr) {
          const errText = (signUpErr.message || '').toLowerCase();
          // If the user is already registered (very common if they previously clicked 'Continue with Google')
          if (errText.includes('already registered') || errText.includes('already exists')) {
            // Check if their typed password actually works
            const { data: directSignIn, error: directSignInErr } = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password: cleanPassword,
            });

            if (!directSignInErr && directSignIn?.session) {
              savePersistedMemberUser(directSignIn.session.user);
              await syncUserProfileActivity(directSignIn.session.user);
              toast.success('Account found! Welcome back 🎉');
              navigate('/');
              return;
            }

            // If sign-in with password fails, they created this via Google OAuth
            if (isGmailAddress(cleanEmail)) {
              setGoogleAccountDetected(true);
              toast.info('This Gmail is already registered! Click "Continue with Google" above to sign in.');
            } else {
              toast.error('An account with this email already exists. Sign in or reset your password.');
            }
            setMode('login');
            return;
          }
          throw signUpErr;
        }

        // Detect obfuscated duplicate signup (Supabase returns identities: [] when email already exists and Confirm Email is enabled)
        const isExistingObfuscatedUser =
          Array.isArray(signUpData?.user?.identities) && signUpData.user.identities.length === 0;

        if (refCode && signUpData?.user && !isExistingObfuscatedUser) {
          callEdgeFn('apply-referral-on-signup', {
            referral_code: refCode,
            new_user_id: signUpData.user.id,
          }).catch(() => {});
        }

        // Always attempt signInWithPassword after signUp so that:
        // 1. Supabase `auth.users.last_sign_in_at` ("Last Sign In" in backend) is guaranteed to be stamped immediately.
        // 2. If the user already had an account with this password, they are signed right in.
        // 3. `public.profiles.updated_at` ("Last Seen") is immediately synced.
        const { data: autoLogin, error: autoLoginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (!autoLoginErr && autoLogin?.session) {
          savePersistedMemberUser(autoLogin.session.user);
          await syncUserProfileActivity(autoLogin.session.user);
          toast.success('Account created successfully! Welcome to PredictPro 🎉');
          navigate('/');
          return;
        }

        // If signUp already returned an active session directly
        if (signUpData?.session && signUpData?.user) {
          savePersistedMemberUser(signUpData.user);
          await syncUserProfileActivity(signUpData.user);
          toast.success('Account created successfully! Welcome to PredictPro 🎉');
          navigate('/');
          return;
        }

        if (isExistingObfuscatedUser) {
          if (isGmailAddress(cleanEmail)) {
            setGoogleAccountDetected(true);
            toast.info('This Gmail is already registered! Click "Continue with Google" above or sign in.');
          } else {
            toast.error('An account with this email already exists. Please sign in or reset your password.');
          }
          setMode('login');
          return;
        }

        const autoErrText = (autoLoginErr?.message || '').toLowerCase();
        if (autoErrText.includes('email not confirmed') || !signUpData?.session) {
          setPendingVerificationEmail(cleanEmail);
          setMode('login');
          toast.success('Account created! Please click the verification link sent to your email to complete your first sign-in.');
          return;
        }

        throw autoLoginErr || new Error('Account created, please sign in below.');
      }

      // LOGIN MODE
      if (!cleanPassword) {
        toast.error('Please enter your password');
        return;
      }

      const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (loginErr) {
        const msg = loginErr.message || '';
        if (msg.toLowerCase().includes('invalid login credentials') && isGmailAddress(cleanEmail)) {
          setGoogleAccountDetected(true);
          toast.error('Invalid credentials. If you created this account with Google, click "Continue with Google" above.');
          return;
        }
        if (msg.toLowerCase().includes('email not confirmed')) {
          setPendingVerificationEmail(cleanEmail);
        }
        throw loginErr;
      }

      if (!loginData?.session || !loginData?.user) {
        throw new Error('Unable to establish a login session. Please check your internet connection and try again.');
      }

      setPendingVerificationEmail(null);
      savePersistedMemberUser(loginData.session.user);
      await syncUserProfileActivity(loginData.session.user);
      toast.success('Welcome back! 🎉');
      navigate('/');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (msg.includes('Invalid login')) {
        toast.error('Wrong email or password.');
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setPendingVerificationEmail(cleanEmail);
        toast.error('Please verify your email first. You can resend the confirmation link below.');
      } else if (msg.includes('already registered')) {
        toast.error('Account already exists. Please sign in.');
        setMode('login');
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const TITLES = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Reset your password',
  };

  return (
    <main id="main-content" className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <SEO title="Sign In or Create Account | PredictPro Intelligence" description="Sign in or create a free PredictPro Intelligence account to save teams, match watchlists, and football statistics preferences." canonical="/auth" />
      <div className="w-full max-w-md">
        {params.get('ref') && (
          <div className="mb-4 flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-lg px-4 py-2.5 text-sm">
            <Gift className="h-4 w-4 text-primary flex-shrink-0" />
            <span>You were invited to join <b>PredictPro Intelligence</b> — create a free research workspace.</span>
          </div>
        )}
        {/* Logo */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-black">PP</div>
            <span className="text-xl font-bold">PredictPro Intelligence</span>
          </Link>
          <h1 className="text-2xl font-black">{TITLES[mode]}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {mode === 'login' ? 'Access your saved match watchlists and club analytics' : mode === 'register' ? 'Create your free football analytics profile' : 'We\'ll send you a reset link'}
          </p>
        </div>

        <Card className="border-border/60 shadow-xl">
          <CardContent className="p-6 space-y-4">
            {/* Google Sign In */}
            {mode !== 'forgot' && (
              <>
                <Button
                  onClick={handleGoogle}
                  disabled={googleLoading}
                  variant="outline"
                  className={`w-full gap-3 h-11 border-2 font-medium transition-all ${
                    googleAccountDetected
                      ? 'border-primary ring-2 ring-primary/30 bg-primary/10 text-primary font-bold'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  )}
                  {googleAccountDetected ? 'Sign In with Google (Detected)' : 'Continue with Google'}
                </Button>

                {/* Recovery helper for Supabase Site URL typo (predicpro.guru/?code=...) */}
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowRedirectRecovery((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-2 text-left font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>Redirected to <code className="text-amber-500 font-mono">predicpro.guru/?code=...</code>? Complete login here</span>
                    </span>
                    {showRedirectRecovery ? (
                      <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                    )}
                  </button>

                  {showRedirectRecovery && (
                    <div className="mt-2.5 pt-2.5 border-t border-border/60 space-y-2.5">
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        If Google sign-in redirected to <b className="text-foreground">predicpro.guru/?code=...</b> (missing the &ldquo;t&rdquo;), paste that full URL or code below to finish logging in immediately:
                      </p>
                      <div className="flex gap-1.5">
                        <Input
                          type="text"
                          value={recoveryInput}
                          onChange={(e) => setRecoveryInput(e.target.value)}
                          placeholder="Paste https://predicpro.guru/?code=... here"
                          className="h-8 text-xs font-mono"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={exchangingCode}
                          onClick={handleCompleteRecoveryCode}
                          className="h-8 px-3 text-xs font-semibold shrink-0"
                        >
                          {exchangingCode ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Complete Login'}
                        </Button>
                      </div>

                      <div className="rounded-lg bg-background/80 border border-border/60 p-2.5 space-y-1.5 text-[11px]">
                        <p className="font-semibold text-foreground">
                          Permanent 10-Second Fix in Supabase Dashboard (Authentication → URL Configuration):
                        </p>
                        <div className="flex items-center justify-between gap-2 bg-muted/40 rounded px-2 py-1">
                          <span className="truncate">
                            <span className="text-muted-foreground">Site URL: </span>
                            <code className="text-emerald-500 font-mono font-semibold">https://www.predictpro.guru</code>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyConfigValue('Site URL', 'https://www.predictpro.guru')}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline shrink-0"
                          >
                            {copiedField === 'Site URL' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            Copy
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2 bg-muted/40 rounded px-2 py-1">
                          <span className="truncate">
                            <span className="text-muted-foreground">Redirect URLs: </span>
                            <code className="text-primary font-mono">https://www.predictpro.guru/**</code>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyConfigValue(
                                'Redirect URLs',
                                'https://www.predictpro.guru/**, https://predictpro.guru/**, https://ais-dev-utwwxl5ytt22cwj5s4o4rd-937574102702.europe-west2.run.app/**, https://ais-pre-utwwxl5ytt22cwj5s4o4rd-937574102702.europe-west2.run.app/**'
                              )
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline shrink-0"
                          >
                            {copiedField === 'Redirect URLs' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            Copy All
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"/></div>
                  <div className="relative flex justify-center">
                    <span className="bg-background px-3 text-xs text-muted-foreground">or continue with email</span>
                  </div>
                </div>
              </>
            )}

            {/* Email/Password form with declarative WebMCP */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
              toolname="authenticate_predictpro_user"
              tooldescription="Sign in, create a free account, or request a password reset for PredictPro AI football predictions"
              className="space-y-4"
            >
              <div className="space-y-3">
                {mode === 'register' && (
                  <div>
                    <Label htmlFor="fullName" className="text-sm">Full Name</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      autoComplete="name"
                      toolparamdescription="Full name of the user creating a PredictPro account"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1"
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="email" className="text-sm">Email</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      toolparamdescription="Email address for PredictPro account authentication"
                      value={email}
                      onChange={e => {
                        setEmail(e.target.value);
                        if (googleAccountDetected) setGoogleAccountDetected(false);
                      }}
                      placeholder="you@example.com"
                      className="pl-9"
                      autoComplete="email"
                    />
                  </div>
                  {isGmailAddress(email) && mode === 'register' && (
                    <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                      <span className="text-primary font-medium">Tip:</span> You can sign up with password below, or use 1-click Google sign-in above.
                    </p>
                  )}
                  {googleAccountDetected && (
                    <div className="mt-2 p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-xs text-foreground space-y-1">
                      <p className="font-semibold text-primary">Google Account Detected</p>
                      <p>This email is linked to Google sign-in. Click the highlighted <b>"Sign In with Google"</b> button above to log in instantly.</p>
                    </div>
                  )}
                  {pendingVerificationEmail && (
                    <div className="mt-2.5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-foreground space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Email Verification Pending</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        We sent a confirmation link to <b className="text-foreground">{pendingVerificationEmail}</b>. Click the link in your email to activate your session and record your first sign-in.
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
                        {resendingEmail ? 'Sending Confirmation Link...' : 'Resend Verification Email'}
                      </Button>
                    </div>
                  )}
                </div>
                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <Label htmlFor="password" className="text-sm">Password</Label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setMode('forgot')}
                          aria-label="Forgot password? Switch to reset password screen"
                          className="text-xs text-primary hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="password"
                        name="password"
                        type={showPass ? 'text' : 'password'}
                        toolparamdescription="Account password (at least 6 characters)"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder={mode === 'register' ? 'Min 6 characters' : '••••••••'}
                        className="pl-9 pr-10"
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(s => !s)}
                        aria-label={showPass ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showPass ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                aria-label={mode === 'login' ? 'Sign In to PredictPro' : mode === 'register' ? 'Create Free PredictPro Account' : 'Send Password Reset Link'}
                className="w-full h-11 font-semibold gap-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" aria-hidden="true" />}
                {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
              </Button>
            </form>

            {/* Mode switchers */}
            <div className="text-center text-sm pt-1">
              {mode === 'login' && (
                <p className="text-muted-foreground">
                  No account? <button type="button" onClick={() => setMode('register')} aria-label="Switch to create account screen" className="text-primary font-medium hover:underline">Sign up free</button>
                </p>
              )}
              {mode === 'register' && (
                <p className="text-muted-foreground">
                  Already have one? <button type="button" onClick={() => setMode('login')} aria-label="Switch to sign in screen" className="text-primary font-medium hover:underline">Sign in</button>
                </p>
              )}
              {mode === 'forgot' && (
                <button type="button" onClick={() => setMode('login')} aria-label="Return to sign in screen" className="text-primary font-medium hover:underline flex items-center gap-1 mx-auto">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />Back to sign in
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {!isInstalled && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => triggerPWAInstallFlow()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-xs font-bold transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PredictPro App to Home Screen</span>
            </button>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground mt-4">
          By continuing you agree to our{' '}
          <Link to="/about" className="underline hover:text-foreground">Terms of Service</Link> and{' '}
          <Link to="/about" className="underline hover:text-foreground">Privacy Policy</Link>
        </p>
      </div>
    </main>
  );
}
