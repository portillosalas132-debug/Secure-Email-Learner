import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useHttpHeaders } from "@workspace/api-client-react";
import { Search, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { TerminalOutput } from "@/components/terminal-output";

const schema = z.object({
  url: z.string().url("INVALID_URL").min(1, "REQUIRED_FIELD"),
});

export default function HttpHeadersPage() {
  const [output, setOutput] = useState<string>("");
  const execute = useHttpHeaders();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { url: "" },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    setOutput(`[SYS] Inspecting HTTP headers for ${data.url}...\n`);
    execute.mutate({ data }, {
      onSuccess: (res) => {
        if (res.error) {
          setOutput(prev => prev + `\n[ERR] ${res.error}\n`);
          return;
        }
        let out = `\n[OK] STATUS: ${res.statusCode} ${res.statusText} (${res.responseTime}ms)\n\n`;
        
        if (res.redirectChain && res.redirectChain.length > 0) {
          out += `[REDIRECTS]\n`;
          res.redirectChain.forEach((u, i) => {
            out += `  ${i+1}. ${u}\n`;
          });
          out += `\n`;
        }

        out += `[HEADERS]\n`;
        Object.entries(res.headers).forEach(([k, v]) => {
          out += `  ${k}: ${v}\n`;
        });
        setOutput(prev => prev + out);
      },
      onError: (err) => {
        setOutput(prev => prev + `\n[FATAL] Execution failed: ${(err.data as any)?.error || "Unknown error"}\n`);
      }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between border-b border-green-900/50 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-green-500 tracking-widest flex items-center gap-2">
            <Search className="w-6 h-6" />
            HTTP_INSPECTOR
          </h1>
          <p className="text-green-700 text-sm mt-1">Analyze raw HTTP response headers</p>
        </div>
      </div>

      <div className="border border-green-900/50 bg-black/30 p-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-3 items-start">
            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormControl>
                    <Input placeholder="TARGET_URL (e.g. https://example.com)" {...field} className="bg-black border-green-900 focus-visible:ring-green-500 text-green-400 font-mono placeholder:text-green-900" />
                  </FormControl>
                  <FormMessage className="text-red-400 text-xs" />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={execute.isPending} className="w-full md:w-auto bg-green-600 text-black hover:bg-green-500 font-bold">
              <Play className="w-4 h-4 mr-2" />
              EXECUTE
            </Button>
          </form>
        </Form>
      </div>

      <TerminalOutput loading={execute.isPending}>
        {output || "Awaiting target input..."}
      </TerminalOutput>
    </div>
  );
}