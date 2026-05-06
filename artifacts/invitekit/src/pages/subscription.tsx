import { useGetSubscription, getGetSubscriptionQueryKey, useUpgradeSubscription, useGetInvitationStats, getGetInvitationStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CreditCard, Check, X, ShieldAlert, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function SubscriptionPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: sub, isLoading: subLoading } = useGetSubscription({ query: { queryKey: getGetSubscriptionQueryKey() } });
  const { data: stats, isLoading: statsLoading } = useGetInvitationStats({ query: { queryKey: getGetInvitationStatsQueryKey() } });
  
  const upgrade = useUpgradeSubscription();

  const isPremium = sub?.plan === "premium";

  const handleUpgrade = () => {
    upgrade.mutate({ data: { plan: "premium", durationMonths: 1 } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSubscriptionQueryKey() });
        toast({ title: "UPGRADE_COMPLETE", description: "PRO modules unlocked.", className: "bg-cyan-950 border-cyan-500 text-cyan-500" });
      },
      onError: (err) => {
        toast({ title: "UPGRADE_FAILED", description: (err.data as any)?.error || "Transaction declined.", variant: "destructive" });
      }
    });
  };

  const emailPercent = stats ? (stats.sentToday / stats.dailyLimit) * 100 : 0;
  const contactPercent = stats ? (stats.totalContacts / stats.maxContacts) * 100 : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <CreditCard className="w-6 h-6" />
            LICENSE_MANAGEMENT
          </h1>
          <p className="text-green-700 text-sm mt-1">Upgrade system capabilities</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="border border-green-900/50 bg-black/50 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-green-500 mb-2 border-b border-green-900/50 pb-2">BASIC_TIER</h2>
            <ul className="space-y-3 mt-4 text-sm text-green-600">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Max 5 contacts</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> 100 emails/day</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Basic Recon Tools</li>
              <li className="flex items-center gap-2 opacity-50"><X className="w-4 h-4 text-red-500" /> Port Scanner</li>
              <li className="flex items-center gap-2 opacity-50"><X className="w-4 h-4 text-red-500" /> Traceroute</li>
            </ul>
          </div>
          <div className="mt-8 text-center text-green-700 font-bold border border-green-900/30 py-3 bg-green-950/10">
            {isPremium ? "" : "CURRENT_ACTIVE_TIER"}
          </div>
        </div>

        <div className="border border-cyan-500/50 bg-black/50 p-6 flex flex-col justify-between shadow-[0_0_20px_rgba(0,255,255,0.1)] relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-cyan-900 text-cyan-400 text-xs px-3 py-1 font-bold tracking-widest transform rotate-45 translate-x-4 translate-y-2">
            PRO
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyan-400 mb-2 border-b border-cyan-900/50 pb-2 flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-500" />
              TACTICAL_TIER
            </h2>
            <ul className="space-y-3 mt-4 text-sm text-cyan-600">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-cyan-500" /> Max 15 contacts</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-cyan-500" /> 1000 emails/day</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-cyan-500" /> Basic Recon Tools</li>
              <li className="flex items-center gap-2 text-cyan-400 font-bold"><Check className="w-4 h-4 text-cyan-500" /> Port Scanner Module</li>
              <li className="flex items-center gap-2 text-cyan-400 font-bold"><Check className="w-4 h-4 text-cyan-500" /> Traceroute Module</li>
            </ul>
          </div>
          <div className="mt-8">
            {isPremium ? (
              <div className="text-center text-cyan-400 font-bold border border-cyan-500/50 py-3 bg-cyan-950/20 shadow-[0_0_10px_rgba(0,255,255,0.2)]">
                ACTIVE_PRO_LICENSE
              </div>
            ) : (
              <Button 
                onClick={handleUpgrade} 
                disabled={upgrade.isPending}
                className="w-full bg-cyan-600 text-black hover:bg-cyan-500 font-bold tracking-widest shadow-[0_0_15px_rgba(0,255,255,0.3)]"
              >
                {upgrade.isPending ? "PROCESSING..." : "ACQUIRE_LICENSE"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="border border-green-900/50 bg-black/30 p-6">
        <h3 className="text-lg font-bold text-green-500 mb-4 flex items-center gap-2 border-b border-green-900/50 pb-2">
          <ShieldAlert className="w-5 h-5" />
          CURRENT_USAGE_LIMITS
        </h3>
        
        <div className="space-y-6">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-green-600">EMAILS_DISPATCHED_TODAY</span>
              <span className="text-green-400 font-bold">{stats?.sentToday || 0} / {stats?.dailyLimit || 0}</span>
            </div>
            <Progress value={emailPercent} className="h-2 bg-green-950" indicatorClassName={isPremium ? "bg-cyan-500 shadow-[0_0_5px_rgba(0,255,255,0.5)]" : "bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]"} />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-green-600">CONTACT_STORAGE</span>
              <span className="text-green-400 font-bold">{stats?.totalContacts || 0} / {stats?.maxContacts || 0}</span>
            </div>
            <Progress value={contactPercent} className="h-2 bg-green-950" indicatorClassName={isPremium ? "bg-cyan-500 shadow-[0_0_5px_rgba(0,255,255,0.5)]" : "bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]"} />
          </div>
        </div>
      </div>
    </div>
  );
}