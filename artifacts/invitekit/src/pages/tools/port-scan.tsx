import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { usePortScan } from "@workspace/api-client-react";
import { Network, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { TerminalOutput } from "@/components/terminal-output";

const schema = z.object({
  host: z.string().min(1, "REQUIRED_FIELD"),
});

export default function PortScanPage() {
  const [output, setOutput] = useState<string>("");
  const execute = usePortScan();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { host: "" },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    setOutput(`[SYS] Initiating TCP port scan on ${data.host}...\n[SYS] Scanning common ports...\n`);
    execute.mutate({ data: { host: data.host, ports: [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3306, 8080] } }, {
      onSuccess: (res) => {
        if (res.error) {
          setOutput(prev => prev + `\n[ERR] ${res.error}\n`);
          return;
        }
        let out = `\n[SCAN_RESULTS]\n`;
        res.openPorts.forEach(p => {
          out += `  PORT ${p.port.toString().padEnd(5)} | ${p.service.padEnd(10)} | ${p.open ? 'OPEN' : 'CLOSED/FILTERED'}\n`;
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
          <h1 className="text-2xl font-bold text-cyan-500 tracking-widest flex items-center gap-2 drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
            <Network className="w-6 h-6" />
            PORT_SCANNER
          </h1>
          <p className="text-cyan-700 text-sm mt-1">Scan common TCP ports for vulnerabilities</p>
        </div>
        <div className="px-3 py-1 text-xs font-bold tracking-widest border border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.2)]">
          PRO_MODULE
        </div>
      </div>

      <div className="border border-cyan-900/50 bg-black/30 p-4 shadow-[0_0_15px_rgba(0,255,255,0.05)]">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-3 items-start">
            <FormField
              control={form.control}
              name="host"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormControl>
                    <Input placeholder="TARGET_IP_OR_HOST" {...field} className="bg-black border-cyan-900 focus-visible:ring-cyan-500 text-cyan-400 font-mono placeholder:text-cyan-900" />
                  </FormControl>
                  <FormMessage className="text-red-400 text-xs" />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={execute.isPending} className="w-full md:w-auto bg-cyan-600 text-black hover:bg-cyan-500 font-bold shadow-[0_0_10px_rgba(0,255,255,0.2)]">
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