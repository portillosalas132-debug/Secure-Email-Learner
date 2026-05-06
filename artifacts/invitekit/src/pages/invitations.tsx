import { useState } from "react";
import { useGetContacts, getGetContactsQueryKey, useSendInvitations, useGetInvitations, getGetInvitationsQueryKey, useGetInvitationStats, getGetInvitationStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Send, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { TerminalOutput } from "@/components/terminal-output";

const composeSchema = z.object({
  subject: z.string().min(1, "REQUIRED_FIELD"),
  message: z.string().min(1, "REQUIRED_FIELD"),
});

export default function InvitationsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: contacts } = useGetContacts({ query: { queryKey: getGetContactsQueryKey() } });
  const { data: stats, isLoading: statsLoading } = useGetInvitationStats({ query: { queryKey: getGetInvitationStatsQueryKey() } });
  const { data: history, isLoading: historyLoading } = useGetInvitations({}, { query: { queryKey: getGetInvitationsQueryKey() } });
  
  const sendInvitations = useSendInvitations();

  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [output, setOutput] = useState<string>("");

  const form = useForm<z.infer<typeof composeSchema>>({
    resolver: zodResolver(composeSchema),
    defaultValues: { subject: "", message: "" },
  });

  const dailyLimit = stats?.dailyLimit || 100;
  const sentToday = stats?.sentToday || 0;
  const remaining = stats?.remaining || 100;
  const limitReached = remaining <= 0;
  const percent = (sentToday / dailyLimit) * 100;

  const toggleContact = (email: string) => {
    setSelectedContacts(prev => 
      prev.includes(email) ? prev.filter(e => e !== email) : [...prev, email]
    );
  };

  const selectAll = () => {
    if (contacts) setSelectedContacts(contacts.map(c => c.email));
  };

  const deselectAll = () => {
    setSelectedContacts([]);
  };

  const onSubmit = (data: z.infer<typeof composeSchema>) => {
    if (selectedContacts.length === 0) {
      toast({ title: "NO_TARGETS", description: "Select at least one contact to dispatch.", variant: "destructive" });
      return;
    }
    if (selectedContacts.length > remaining) {
      toast({ title: "LIMIT_EXCEEDED", description: `Cannot send ${selectedContacts.length} emails. Only ${remaining} remaining today.`, variant: "destructive" });
      return;
    }

    setOutput(`[SYS] Initiating mass dispatch sequence...\n[SYS] Target count: ${selectedContacts.length}\n[SYS] Establishing secure SMTP connection...\n`);

    sendInvitations.mutate({ 
      data: { 
        recipients: selectedContacts, 
        subject: data.subject, 
        message: data.message 
      } 
    }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetInvitationStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInvitationsQueryKey() });
        
        let out = `[SYS] Dispatch sequence complete.\n[SYS] Successful: ${res.sent}\n[SYS] Failed: ${res.failed}\n\n`;
        res.details.forEach(d => {
          out += `[${d.status === 'sent' ? 'OK' : 'ERR'}] ${d.email} ${d.error ? `- ${d.error}` : ''}\n`;
        });
        setOutput(prev => prev + out);
        setSelectedContacts([]);
        form.reset();
        toast({ title: "DISPATCH_COMPLETE", description: `${res.sent} emails sent successfully.`, className: "bg-green-950 border-green-500 text-green-500" });
      },
      onError: (err) => {
        setOutput(prev => prev + `\n[FATAL] Dispatch failed: ${err.data?.error || "Unknown error"}\n`);
        toast({ title: "ERROR", description: err.data?.error || "Failed to dispatch emails.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <Mail className="w-6 h-6" />
            MASS_DISPATCH_SYSTEM
          </h1>
          <p className="text-green-700 text-sm mt-1">Compose and broadcast secure communications</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="border border-green-900/50 bg-black/50 p-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-green-500">DAILY_QUOTA</span>
              <span className="text-green-400 font-bold">{sentToday} / {dailyLimit}</span>
            </div>
            <Progress value={percent} className="h-2 bg-green-950" indicatorClassName={percent > 90 ? "bg-red-500" : "bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]"} />
            {limitReached && (
              <div className="mt-3 text-xs text-red-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                DAILY_QUOTA_EXCEEDED
              </div>
            )}
          </div>

          <div className="border border-green-900/50 bg-black/30 p-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-green-500">PAYLOAD_SUBJECT</FormLabel>
                      <FormControl>
                        <Input {...field} className="bg-black border-green-900 focus-visible:ring-green-500 text-green-400 font-mono placeholder:text-green-900" />
                      </FormControl>
                      <FormMessage className="text-red-400 text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-green-500">PAYLOAD_BODY</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={6} className="bg-black border-green-900 focus-visible:ring-green-500 text-green-400 font-mono placeholder:text-green-900 resize-none" />
                      </FormControl>
                      <FormMessage className="text-red-400 text-xs" />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={limitReached || sendInvitations.isPending || selectedContacts.length === 0} className="w-full bg-green-600 text-black hover:bg-green-500 font-bold h-12 text-lg tracking-widest shadow-[0_0_15px_rgba(0,255,0,0.2)]">
                  <Send className="w-5 h-5 mr-2" />
                  INITIATE_BROADCAST
                </Button>
              </form>
            </Form>
          </div>

          {(output || sendInvitations.isPending) && (
            <TerminalOutput title="DISPATCH_LOG" loading={sendInvitations.isPending}>
              {output}
            </TerminalOutput>
          )}
        </div>

        <div className="space-y-6">
          <div className="border border-green-900/50 bg-black/30 p-4 h-[400px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-green-500">TARGET_SELECTOR</h2>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={selectAll} className="h-7 text-[10px] border-green-900 text-green-500 hover:bg-green-900/30">ALL</Button>
                <Button type="button" variant="outline" size="sm" onClick={deselectAll} className="h-7 text-[10px] border-green-900 text-green-500 hover:bg-green-900/30">NONE</Button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {!contacts?.length ? (
                <div className="text-xs text-green-700 text-center py-4">NO_TARGETS_AVAILABLE</div>
              ) : (
                contacts.map(c => (
                  <div 
                    key={c.id} 
                    onClick={() => toggleContact(c.email)}
                    className={`p-2 border cursor-pointer flex items-center justify-between transition-colors ${selectedContacts.includes(c.email) ? 'border-green-500 bg-green-900/20' : 'border-green-900/50 hover:border-green-700'}`}
                  >
                    <div className="truncate flex-1">
                      <div className="text-xs text-green-400 font-bold truncate">{c.email}</div>
                      {c.name && <div className="text-[10px] text-green-700 truncate">{c.name}</div>}
                    </div>
                    {selectedContacts.includes(c.email) && <CheckCircle2 className="w-4 h-4 text-green-500 ml-2 shrink-0" />}
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 text-xs text-green-500 border-t border-green-900/50 pt-2 text-right">
              SELECTED: {selectedContacts.length}
            </div>
          </div>
        </div>
      </div>

      <div className="border border-green-900/50 bg-black/50 overflow-hidden mt-8">
        <div className="bg-green-950/20 px-4 py-3 border-b border-green-900/50 font-bold text-sm text-green-500">
          DISPATCH_HISTORY
        </div>
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-green-700 bg-black/30 border-b border-green-900/50">
            <tr>
              <th className="px-4 py-3 font-normal">TIMESTAMP</th>
              <th className="px-4 py-3 font-normal">TARGET</th>
              <th className="px-4 py-3 font-normal">SUBJECT</th>
              <th className="px-4 py-3 font-normal">STATUS</th>
            </tr>
          </thead>
          <tbody>
            {historyLoading ? (
              [1,2,3].map(i => (
                <tr key={i} className="border-b border-green-900/20">
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24 bg-green-900/20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-32 bg-green-900/20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-40 bg-green-900/20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-16 bg-green-900/20" /></td>
                </tr>
              ))
            ) : history?.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-green-700">NO_LOGS_FOUND</td>
              </tr>
            ) : (
              history?.map((h) => (
                <tr key={h.id} className="border-b border-green-900/20 hover:bg-green-900/10 transition-colors">
                  <td className="px-4 py-3 font-medium text-green-700">{new Date(h.sentAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-green-400">{h.recipientEmail}</td>
                  <td className="px-4 py-3 text-green-600 truncate max-w-[200px]">{h.subject}</td>
                  <td className="px-4 py-3">
                    {h.status === 'sent' ? (
                      <span className="text-green-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> SUCCESS</span>
                    ) : (
                      <span className="text-red-500 flex items-center gap-1" title={h.errorMessage || ''}><XCircle className="w-3 h-3" /> FAILED</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}