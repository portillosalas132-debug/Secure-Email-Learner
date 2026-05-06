import { useState } from "react";
import { useGetContacts, getGetContactsQueryKey, useCreateContact, useDeleteContact, useGetSubscription, getGetSubscriptionQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Users, Trash2, Plus, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const contactSchema = z.object({
  email: z.string().email("INVALID_EMAIL_FORMAT"),
  name: z.string().optional(),
  provider: z.enum(["gmail", "hotmail", "other"]),
});

export default function ContactsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: contacts, isLoading: contactsLoading } = useGetContacts({ query: { queryKey: getGetContactsQueryKey() } });
  const { data: sub, isLoading: subLoading } = useGetSubscription({ query: { queryKey: getGetSubscriptionQueryKey() } });
  
  const createContact = useCreateContact();
  const deleteContact = useDeleteContact();

  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: { email: "", name: "", provider: "other" },
  });

  const totalContacts = contacts?.length || 0;
  const maxContacts = sub?.maxContacts || 5;
  const limitReached = totalContacts >= maxContacts;
  const percent = (totalContacts / maxContacts) * 100;

  const onSubmit = (data: z.infer<typeof contactSchema>) => {
    if (limitReached) {
      toast({ title: "LIMIT_REACHED", description: "Maximum contact capacity exceeded.", variant: "destructive" });
      return;
    }
    createContact.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetContactsQueryKey() });
        form.reset();
        toast({ title: "SUCCESS", description: "Contact injected into database.", className: "bg-green-950 border-green-500 text-green-500" });
      },
      onError: (err) => {
        toast({ title: "ERROR", description: err.data?.error || "Failed to inject contact.", variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteContact.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetContactsQueryKey() });
        toast({ title: "DELETED", description: "Contact purged.", className: "bg-green-950 border-green-500 text-green-500" });
      }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <Users className="w-6 h-6" />
            CONTACT_DATABASE
          </h1>
          <p className="text-green-700 text-sm mt-1">Manage target recipients</p>
        </div>
      </div>

      <div className="border border-green-900/50 bg-black/50 p-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-green-500">STORAGE_CAPACITY</span>
          <span className="text-green-400 font-bold">{totalContacts} / {maxContacts}</span>
        </div>
        <Progress value={percent} className="h-2 bg-green-950" indicatorClassName={percent > 90 ? "bg-red-500" : "bg-green-500 shadow-[0_0_5px_rgba(0,255,0,0.5)]"} />
        {limitReached && (
          <div className="mt-3 text-xs text-red-400 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            CAPACITY_EXCEEDED. Upgrade subscription to expand storage.
          </div>
        )}
      </div>

      <div className="border border-green-900/50 bg-black/30 p-4">
        <h2 className="text-sm font-bold text-green-500 mb-4">INJECT_NEW_RECORD</h2>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-3 items-start">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormControl>
                    <Input placeholder="target@domain.com" {...field} className="bg-black border-green-900 focus-visible:ring-green-500 text-green-400 font-mono placeholder:text-green-900" />
                  </FormControl>
                  <FormMessage className="text-red-400 text-xs" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormControl>
                    <Input placeholder="ALIAS (OPTIONAL)" {...field} value={field.value || ""} className="bg-black border-green-900 focus-visible:ring-green-500 text-green-400 font-mono placeholder:text-green-900" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="provider"
              render={({ field }) => (
                <FormItem className="w-full md:w-40">
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-black border-green-900 text-green-400 focus:ring-green-500">
                        <SelectValue placeholder="PROVIDER" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-black border-green-900 text-green-400">
                      <SelectItem value="gmail">GMAIL</SelectItem>
                      <SelectItem value="hotmail">HOTMAIL</SelectItem>
                      <SelectItem value="other">OTHER</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <Button type="submit" disabled={limitReached || createContact.isPending} className="w-full md:w-auto bg-green-600 text-black hover:bg-green-500 font-bold">
              <Plus className="w-4 h-4 mr-2" />
              INJECT
            </Button>
          </form>
        </Form>
      </div>

      <div className="border border-green-900/50 bg-black/50 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-green-700 bg-green-950/20 border-b border-green-900/50">
            <tr>
              <th className="px-4 py-3 font-normal">EMAIL</th>
              <th className="px-4 py-3 font-normal">ALIAS</th>
              <th className="px-4 py-3 font-normal">PROVIDER</th>
              <th className="px-4 py-3 font-normal text-right">ACTION</th>
            </tr>
          </thead>
          <tbody>
            {contactsLoading ? (
              [1,2,3].map(i => (
                <tr key={i} className="border-b border-green-900/20">
                  <td className="px-4 py-3"><Skeleton className="h-4 w-32 bg-green-900/20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24 bg-green-900/20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-16 bg-green-900/20" /></td>
                  <td className="px-4 py-3"></td>
                </tr>
              ))
            ) : contacts?.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-green-700">NO_RECORDS_FOUND</td>
              </tr>
            ) : (
              contacts?.map((c) => (
                <tr key={c.id} className="border-b border-green-900/20 hover:bg-green-900/10 transition-colors group">
                  <td className="px-4 py-3 font-medium text-green-400">{c.email}</td>
                  <td className="px-4 py-3 text-green-600">{c.name || "---"}</td>
                  <td className="px-4 py-3 text-green-600">{c.provider.toUpperCase()}</td>
                  <td className="px-4 py-3 text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(c.id)}
                      disabled={deleteContact.isPending}
                      className="text-green-700 hover:text-red-500 hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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