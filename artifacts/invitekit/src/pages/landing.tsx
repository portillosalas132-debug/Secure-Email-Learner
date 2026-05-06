import { Link } from "wouter";
import { Terminal, Shield, Zap, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-green-500 font-mono relative overflow-hidden flex flex-col">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,0,0.05)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,black_100%)] pointer-events-none" />

      <header className="p-6 relative z-10 flex justify-between items-center border-b border-green-900/50 bg-black/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Terminal className="w-8 h-8 text-green-500" />
          <span className="font-bold text-xl tracking-widest">MAKIABELICO</span>
        </div>
        <div className="flex gap-4">
          <Link href="/sign-in">
            <Button variant="outline" className="border-green-500 text-green-500 hover:bg-green-900/30">
              INIT_SESSION
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
        <div className="max-w-4xl w-full text-center space-y-8">
          <div className="inline-block border border-green-500/30 bg-green-900/20 px-4 py-1.5 text-sm font-bold text-green-400 mb-4 tracking-widest shadow-[0_0_10px_rgba(0,255,0,0.2)]">
            SYSTEM_STATUS: ONLINE
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-green-300 to-green-700 drop-shadow-[0_0_15px_rgba(0,255,0,0.5)]">
            ADVANCED TACTICAL
            <br />
            TOOLKIT
          </h1>
          
          <p className="text-xl text-green-700 max-w-2xl mx-auto leading-relaxed">
            Professional-grade network diagnostics and bulk communication systems. 
            Operate with precision. Execute with power.
          </p>

          <div className="pt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button className="bg-green-600 text-black hover:bg-green-500 h-14 px-8 text-lg font-bold tracking-wider shadow-[0_0_20px_rgba(0,255,0,0.4)]">
                <Zap className="mr-2 w-5 h-5" />
                DEPLOY_WORKSPACE
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-16 text-left">
            <div className="border border-green-900/50 bg-black/50 p-6 backdrop-blur-sm hover:border-green-500/50 transition-colors">
              <Shield className="w-8 h-8 text-green-500 mb-4" />
              <h3 className="text-lg font-bold text-green-400 mb-2">NETWORK_RECON</h3>
              <p className="text-sm text-green-700">DNS lookup, WHOIS, Port Scanning, and Traceroute utilities at your fingertips.</p>
            </div>
            <div className="border border-green-900/50 bg-black/50 p-6 backdrop-blur-sm hover:border-green-500/50 transition-colors">
              <Mail className="w-8 h-8 text-green-500 mb-4" />
              <h3 className="text-lg font-bold text-green-400 mb-2">MASS_DISPATCH</h3>
              <p className="text-sm text-green-700">High-throughput email invitation system with live delivery tracking.</p>
            </div>
            <div className="border border-green-900/50 bg-black/50 p-6 backdrop-blur-sm hover:border-green-500/50 transition-colors">
              <Lock className="w-8 h-8 text-green-500 mb-4" />
              <h3 className="text-lg font-bold text-green-400 mb-2">SECURE_CORE</h3>
              <p className="text-sm text-green-700">SSL verification, HTTP header analysis, and strict validation protocols.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

import { Mail } from "lucide-react";