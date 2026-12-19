import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/shell';
import Home from '@/pages/home';
import Learn from '@/pages/learn';
import Course from '@/pages/course';
import Assistant from '@/pages/assistant';
import Progress from '@/pages/progress';
import Focus from '@/pages/focus';
import Profile from '@/pages/profile';
import { Login, OnboardingWelcome, Signup } from '@/pages/auth';
import { Goal, Plan, StarterPath } from '@/pages/onboarding-steps';

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } });

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/onboarding" component={OnboardingWelcome} />
          <Route path="/onboarding/goal" component={Goal} />
          <Route path="/onboarding/plan" component={Plan} />
          <Route path="/onboarding/starter-path" component={StarterPath} />
          <Route path="/signup" component={Signup} />
          <Route path="/login" component={Login} />
          <Route path="/learn" component={Learn} />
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

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
