import { useGetSubscription, getGetSubscriptionQueryKey, useGetInvitationStats, getGetInvitationStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Zap, Mail, Users, Wrench, Activity, Terminal } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const { data: sub, isLoading: subLoading } = useGetSubscription({ query: { queryKey: getGetSubscriptionQueryKey() } });
  const { data: stats, isLoading: statsLoading } = useGetInvitationStats({ query: { queryKey: getGetInvitationStatsQueryKey() } });

  const emailPercent = stats ? (stats.sentToday / stats.dailyLimit) * 100 : 0;
  const contactPercent = stats ? (stats.totalContacts / stats.maxContacts) * 100 : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <Activity className="w-6 h-6 animate-pulse" />
            SYSTEM_OVERVIEW
          </h1>
          <p className="text-green-700 text-sm mt-1">Real-time metrics and system status</p>
        </div>
        {subLoading ? (
          <Skeleton className="h-8 w-24 bg-green-900/20" />
        ) : (
          <div className={`px-3 py-1 text-xs font-bold tracking-widest border ${sub?.plan === 'premium' ? 'border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.2)]' : 'border-green-500 text-green-500 shadow-[0_0_10px_rgba(0,255,0,0.2)]'}`}>
            PLAN: {sub?.plan.toUpperCase()}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-black/50 border-green-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-green-700 flex items-center gap-2">
              <Mail className="w-4 h-4" />
              EMAILS_DISPATCHED
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16 bg-green-900/20" />
            ) : (
              <div className="text-2xl font-bold text-green-400">{stats?.sentToday} <span className="text-sm text-green-700">/ {stats?.dailyLimit}</span></div>
            )}
            <Progress value={emailPercent} className="h-1 mt-3 bg-green-950" indicatorClassName="bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]" />
          </CardContent>
        </Card>

        <Card className="bg-black/50 border-green-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-green-700 flex items-center gap-2">
              <Users className="w-4 h-4" />
              CONTACTS_STORED
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16 bg-green-900/20" />
            ) : (
              <div className="text-2xl font-bold text-green-400">{stats?.totalContacts} <span className="text-sm text-green-700">/ {stats?.maxContacts}</span></div>
            )}
            <Progress value={contactPercent} className="h-1 mt-3 bg-green-950" indicatorClassName="bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]" />
          </CardContent>
        </Card>

        <Card className="bg-black/50 border-green-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-green-700 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              TOOLS_ACCESS
            </CardTitle>
          </CardHeader>
          <CardContent>
            {subLoading ? (
              <Skeleton className="h-8 w-24 bg-green-900/20" />
            ) : (
              <div className={`text-2xl font-bold ${sub?.toolsAccess === 'full' ? 'text-cyan-400' : 'text-green-400'}`}>
                {sub?.toolsAccess.toUpperCase()}
              </div>
            )}
            <div className="text-xs text-green-700 mt-2">Active modules</div>
          </CardContent>
        </Card>

        <Card className="bg-black/50 border-green-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-green-700 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              SYSTEM_LIFETIME
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16 bg-green-900/20" />
            ) : (
              <div className="text-2xl font-bold text-green-400">{stats?.totalSentAllTime}</div>
            )}
            <div className="text-xs text-green-700 mt-2">Total operations</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div className="border border-green-900/50 bg-black/30 p-4">
          <h2 className="text-lg font-bold text-green-500 border-b border-green-900/50 pb-2 mb-4">QUICK_ACTIONS</h2>
          <div className="space-y-3">
            <Link href="/invitations">
              <Button className="w-full justify-start bg-green-900/20 text-green-400 hover:bg-green-900/40 border border-green-500/30">
                <Mail className="w-4 h-4 mr-3" />
                COMPOSE_INVITATIONS
              </Button>
            </Link>
            <Link href="/contacts">
              <Button className="w-full justify-start bg-green-900/20 text-green-400 hover:bg-green-900/40 border border-green-500/30">
                <Users className="w-4 h-4 mr-3" />
                MANAGE_CONTACTS
              </Button>
            </Link>
            <Link href="/tools">
              <Button className="w-full justify-start bg-green-900/20 text-green-400 hover:bg-green-900/40 border border-green-500/30">
                <Wrench className="w-4 h-4 mr-3" />
                ACCESS_TOOLS_HUB
              </Button>
            </Link>
          </div>
        </div>

        <div className="border border-green-900/50 bg-black/30 p-4 flex flex-col items-center justify-center text-center">
          <Terminal className="w-12 h-12 text-green-800 mb-4" />
          <h3 className="text-green-500 font-bold mb-2">SYSTEM_READY</h3>
          <p className="text-sm text-green-700 max-w-[250px]">
            All diagnostic and communication modules are online and ready for deployment.
          </p>
        </div>
      </div>
    </div>
  );
}