import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { dark } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// Pages
import LandingPage from "@/pages/landing";
import DashboardPage from "@/pages/dashboard";
import ContactsPage from "@/pages/contacts";
import InvitationsPage from "@/pages/invitations";
import ToolsHubPage from "@/pages/tools/index";
import DnsLookupPage from "@/pages/tools/dns";
import HttpHeadersPage from "@/pages/tools/http-headers";
import SslCheckPage from "@/pages/tools/ssl";
import WhoisLookupPage from "@/pages/tools/whois";
import PingPage from "@/pages/tools/ping";
import PortScanPage from "@/pages/tools/port-scan";
import IpGeoPage from "@/pages/tools/ip-geo";
import TraceroutePage from "@/pages/tools/traceroute";
import EmailValidatePage from "@/pages/tools/email-validate";
import SubscriptionPage from "@/pages/subscription";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: dark,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(120, 100%, 50%)", // Hacker green
    colorForeground: "hsl(120, 100%, 50%)",
    colorMutedForeground: "hsl(120, 100%, 30%)",
    colorDanger: "hsl(0, 100%, 50%)",
    colorBackground: "hsl(0, 0%, 4%)",
    colorInput: "hsl(0, 0%, 10%)",
    colorInputForeground: "hsl(120, 100%, 50%)",
    colorNeutral: "hsl(120, 100%, 25%)",
    fontFamily: "'Space Mono', monospace",
    borderRadius: "0px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#0a0a0a] border border-green-900 rounded-none w-[440px] max-w-full overflow-hidden shadow-[0_0_20px_rgba(0,255,0,0.1)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-green-500 font-bold tracking-widest",
    headerSubtitle: "text-green-700",
    socialButtonsBlockButtonText: "text-green-500",
    formFieldLabel: "text-green-500",
    footerActionLink: "text-green-400 hover:text-green-300",
    footerActionText: "text-green-700",
    dividerText: "text-green-700 bg-[#0a0a0a]",
    identityPreviewEditButton: "text-green-500",
    formFieldSuccessText: "text-green-500",
    alertText: "text-red-500",
    logoBox: "mb-4",
    logoImage: "w-16 h-16",
    socialButtonsBlockButton: "border-green-900 hover:bg-green-900/20 rounded-none",
    formButtonPrimary: "bg-green-600 hover:bg-green-500 text-black font-bold tracking-widest rounded-none",
    formFieldInput: "bg-black border-green-900 focus:border-green-500 text-green-500 rounded-none",
    footerAction: "bg-black",
    dividerLine: "bg-green-900",
    alert: "bg-red-950/20 border border-red-900 rounded-none",
    otpCodeFieldInput: "bg-black border-green-900 text-green-500 rounded-none",
    formFieldRow: "mb-4",
    main: "p-6",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-black px-4 relative overflow-hidden font-mono">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,0,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
      <div className="relative z-10">
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-black px-4 relative overflow-hidden font-mono">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,0,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
      <div className="relative z-10">
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </div>
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: any }) {
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <Component />
        </Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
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
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          {/* Protected Routes */}
          <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
          <Route path="/contacts"><ProtectedRoute component={ContactsPage} /></Route>
          <Route path="/invitations"><ProtectedRoute component={InvitationsPage} /></Route>
          <Route path="/tools"><ProtectedRoute component={ToolsHubPage} /></Route>
          <Route path="/tools/dns"><ProtectedRoute component={DnsLookupPage} /></Route>
          <Route path="/tools/http-headers"><ProtectedRoute component={HttpHeadersPage} /></Route>
          <Route path="/tools/ssl"><ProtectedRoute component={SslCheckPage} /></Route>
          <Route path="/tools/whois"><ProtectedRoute component={WhoisLookupPage} /></Route>
          <Route path="/tools/ping"><ProtectedRoute component={PingPage} /></Route>
          <Route path="/tools/port-scan"><ProtectedRoute component={PortScanPage} /></Route>
          <Route path="/tools/ip-geo"><ProtectedRoute component={IpGeoPage} /></Route>
          <Route path="/tools/traceroute"><ProtectedRoute component={TraceroutePage} /></Route>
          <Route path="/tools/email-validate"><ProtectedRoute component={EmailValidatePage} /></Route>
          <Route path="/subscription"><ProtectedRoute component={SubscriptionPage} /></Route>
          
          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;