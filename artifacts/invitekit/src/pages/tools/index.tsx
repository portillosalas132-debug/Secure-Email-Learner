import { Link } from "wouter";
import { useGetSubscription, getGetSubscriptionQueryKey } from "@workspace/api-client-react";
import { Wrench, Globe, Search, Lock, ShieldAlert, Navigation, MapPin, Activity, CheckCircle, Network } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const tools = [
  { id: "dns", name: "DNS_LOOKUP", path: "/tools/dns", desc: "Query domain name system records", icon: Globe, premium: false },
  { id: "http-headers", name: "HTTP_INSPECTOR", path: "/tools/http-headers", desc: "Analyze raw HTTP response headers", icon: Search, premium: false },
  { id: "ssl", name: "SSL_CHECKER", path: "/tools/ssl", desc: "Verify SSL/TLS certificate chains", icon: Lock, premium: false },
  { id: "whois", name: "WHOIS_QUERY", path: "/tools/whois", desc: "Retrieve domain registration data", icon: ShieldAlert, premium: false },
  { id: "ping", name: "ICMP_PING", path: "/tools/ping", desc: "Test host reachability", icon: Activity, premium: false },
  { id: "ip-geo", name: "IP_GEOLOCATOR", path: "/tools/ip-geo", desc: "Trace IP physical location", icon: MapPin, premium: false },
  { id: "email-validate", name: "EMAIL_VALIDATOR", path: "/tools/email-validate", desc: "Verify MX records and inbox existence", icon: CheckCircle, premium: false },
  { id: "port-scan", name: "PORT_SCANNER", path: "/tools/port-scan", desc: "Scan common TCP ports for vulnerabilities", icon: Network, premium: true },
  { id: "traceroute", name: "TRACEROUTE", path: "/tools/traceroute", desc: "Map network paths to destination", icon: Navigation, premium: true },
];

export default function ToolsHubPage() {
  const { data: sub, isLoading } = useGetSubscription({ query: { queryKey: getGetSubscriptionQueryKey() } });

  const hasFullAccess = sub?.toolsAccess === "full";

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <Wrench className="w-6 h-6" />
            TOOLS_HUB
          </h1>
          <p className="text-green-700 text-sm mt-1">Diagnostic and reconnaissance utilities</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => {
          const isLocked = tool.premium && !hasFullAccess;
          
          return (
            <Card key={tool.id} className={`bg-black/50 border-green-900/50 hover:border-green-500/50 transition-all ${isLocked ? 'opacity-70' : ''}`}>
              <CardHeader className="pb-2 relative">
                {tool.premium && (
                  <Badge variant="outline" className={`absolute top-4 right-4 ${isLocked ? 'text-red-500 border-red-900' : 'text-cyan-500 border-cyan-900'}`}>
                    PRO
                  </Badge>
                )}
                <CardTitle className="text-green-500 flex items-center gap-2 text-lg">
                  <tool.icon className="w-5 h-5" />
                  {tool.name}
                </CardTitle>
                <CardDescription className="text-green-700">{tool.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-10 w-full bg-green-900/20" />
                ) : isLocked ? (
                  <Link href="/subscription" className="w-full flex items-center justify-center gap-2 h-10 border border-red-900/50 text-red-500 bg-red-950/20 hover:bg-red-900/40 text-sm font-bold tracking-widest transition-colors">
                    <Lock className="w-4 h-4" />
                    UNLOCK_ACCESS
                  </Link>
                ) : (
                  <Link href={tool.path} className="w-full flex items-center justify-center h-10 border border-green-500/30 text-green-400 bg-green-950/20 hover:bg-green-900/40 text-sm font-bold tracking-widest transition-colors shadow-[0_0_10px_rgba(0,255,0,0.05)] hover:shadow-[0_0_15px_rgba(0,255,0,0.2)]">
                    EXECUTE
                  </Link>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}