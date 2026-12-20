import { type ReactNode, useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { useGetProfile } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/shell';
import Home from '@/pages/home';
import Learn from '@/pages/learn';
import Course from '@/pages/course';
import CoursePlayer from '@/pages/course-player';
import Assistant from '@/pages/assistant';
import Progress from '@/pages/progress';
import Focus from '@/pages/focus';
import Profile from '@/pages/profile';
import { OnboardingWelcome } from '@/pages/auth';
import { Goal, Plan, StarterPath } from '@/pages/onboarding-steps';
import {
  SkillAreasStep,
  SkillsCheckStep,
  ResultsStep,
  ChooseFocusStep,
} from '@/pages/skills-check-flow';
import { IntroSplashLogin } from '@/pages/intro';

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsPlacement: 'top' as const,
    socialButtonsVariant: 'blockButton' as const,
  },
  variables: {
    colorPrimary: '#102A5C',
    colorForeground: '#0F172A',
    colorMutedForeground: '#64748B',
    colorDanger: '#DC2626',
    colorBackground: '#FFFFFF',
    colorInput: '#FFFFFF',
    colorInputForeground: '#0F172A',
    colorNeutral: '#0F172A',
    fontFamily: "'Inter', sans-serif",
    borderRadius: '0.75rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-white rounded-3xl border border-slate-200 shadow-xl w-[440px] max-w-full overflow-hidden',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none px-6 py-7',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#0F172A] font-extrabold text-xl',
    headerSubtitle: 'text-[#64748B] text-sm',
    socialButtonsBlockButton: 'border border-slate-200 bg-white hover:bg-slate-50 h-11 rounded-xl',
    socialButtonsBlockButtonText: 'text-[#0F172A] font-semibold text-sm',
    formFieldLabel: 'text-[#0F172A] font-medium text-sm',
    formFieldInput: 'border border-slate-200 bg-white text-[#0F172A] rounded-xl h-11',
    formButtonPrimary: 'bg-[#102A5C] hover:bg-[#163774] text-white font-semibold h-11 rounded-xl',
    footerActionLink: 'text-[#102A5C] font-semibold hover:underline',
    footerActionText: 'text-[#64748B] text-sm',
    dividerText: 'text-[#64748B] text-xs',
    dividerLine: 'bg-slate-200',
    identityPreviewEditButton: 'text-[#102A5C] font-semibold',
    formFieldSuccessText: 'text-emerald-700 text-xs',
    alertText: 'text-red-700 text-sm',
    logoBox: 'justify-center mb-1',
    logoImage: 'h-9 w-auto',
  },
};

function SignInPage() {
  return (
    <div className="min-h-[100dvh] sb-canvas flex flex-col items-center justify-center px-4 py-10">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="min-h-[100dvh] sb-canvas flex flex-col items-center justify-center px-4 py-10">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/onboarding/goal`}
      />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function HomeGate() {
  const { isLoaded, isSignedIn } = useAuth();
  const { data: profile, isLoading } = useGetProfile();

  if (!isLoaded || isLoading) {
    return (
      <div className="fixed inset-0 bg-primary flex items-center justify-center">
        <div className="h-14 w-14 rounded-2xl bg-white/12 border border-white/20 grid place-items-center animate-pulse">
          <svg viewBox="0 0 28 28" className="h-9 w-9" aria-hidden>
            <path d="M5 18c2-6 16-6 18 0" fill="none" stroke="hsl(22 92% 54%)" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M7 18v3M14 14v7M21 18v3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    );
  }

  if (!isSignedIn && !profile?.isAuthenticated) {
    return <IntroSplashLogin />;
  }

  if (profile && !profile.onboardingCompleted) {
    return <Redirect to="/onboarding/goal" />;
  }

  return <Home />;
}

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={HomeGate} />
          <Route path="/intro" component={IntroSplashLogin} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          <Route path="/login">{() => <Redirect to="/sign-in" />}</Route>
          <Route path="/signup">{() => <Redirect to="/sign-up" />}</Route>
          <Route path="/onboarding" component={OnboardingWelcome} />
          <Route path="/onboarding/goal" component={Goal} />
          <Route path="/onboarding/skills-areas" component={SkillAreasStep} />
          <Route path="/onboarding/skills-check" component={SkillsCheckStep} />
          <Route path="/onboarding/results" component={ResultsStep} />
          <Route path="/onboarding/focus" component={ChooseFocusStep} />
          <Route path="/onboarding/plan" component={Plan} />
          <Route path="/onboarding/starter-path" component={StarterPath} />
          <Route path="/learn" component={Learn} />
          <Route path="/courses/:courseId/learn" component={CoursePlayer} />
          <Route path="/courses/:courseId" component={Course} />
          <Route path="/assistant" component={Assistant} />
          <Route path="/progress" component={Progress} />
          <Route path="/focus" component={Focus} />
          <Route path="/profile" component={Profile} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: 'Welcome back to SkillBridge',
            subtitle: 'Sign in with Google or email to continue your learning path',
          },
        },
        signUp: {
          start: {
            title: 'Create your SkillBridge account',
            subtitle: 'Start your personalized career path today',
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
