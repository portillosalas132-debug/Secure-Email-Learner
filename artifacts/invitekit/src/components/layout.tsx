import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { 
  Terminal, 
  LayoutDashboard, 
  Users, 
  Mail, 
  Wrench, 
  CreditCard,
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();

  const navItems = [
    { href: "/dashboard", label: "DASHBOARD", icon: LayoutDashboard },
    { href: "/contacts", label: "CONTACTS", icon: Users },
    { href: "/invitations", label: "INVITATIONS", icon: Mail },
    { href: "/tools", label: "TOOLS_HUB", icon: Wrench },
    { href: "/subscription", label: "SUBSCRIPTION", icon: CreditCard },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-black border-r border-green-900/50 p-4">
      <div className="flex items-center gap-3 mb-8 px-2">
        <Terminal className="w-8 h-8 text-green-500 animate-pulse" />
        <div className="flex flex-col">
          <span className="font-bold text-lg text-green-500 tracking-wider">MAKIABELICO</span>
          <span className="text-xs text-green-700 tracking-widest">SYS_CONTROL</span>
        </div>
      </div>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href}>
              <div className={`flex items-center gap-3 px-3 py-3 rounded-md transition-all cursor-pointer font-mono text-sm ${isActive ? "bg-green-900/30 text-green-400 border border-green-500/30 shadow-[0_0_10px_rgba(0,255,0,0.1)]" : "text-green-700 hover:bg-green-900/20 hover:text-green-500"}`}>
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-green-900/50 pt-4">
        <div className="flex items-center gap-3 px-3 py-2 mb-4">
          <div className="w-8 h-8 rounded-full bg-green-900/50 border border-green-500/50 flex items-center justify-center overflow-hidden">
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt="User" className="w-full h-full object-cover opacity-80 mix-blend-screen" />
            ) : (
              <Users className="w-4 h-4 text-green-500" />
            )}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-xs text-green-500 font-bold truncate">{user?.primaryEmailAddress?.emailAddress}</span>
            <span className="text-[10px] text-green-700">AUTH_VALID</span>
          </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start text-green-500 border-green-900 hover:bg-green-900/30 hover:text-green-400"
          onClick={() => signOut()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          TERMINATE_SESSION
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-green-500 font-mono flex">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-64 h-screen sticky top-0">
        <SidebarContent />
      </div>

      {/* Mobile Header & Sheet */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-black border-b border-green-900/50 flex items-center px-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-green-500 border-green-900">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 border-r border-green-900/50">
            <SidebarContent />
          </SheetContent>
        </Sheet>
        <div className="ml-4 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-green-500" />
          <span className="font-bold text-sm text-green-500">MAKIABELICO</span>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen max-w-full overflow-x-hidden pt-14 md:pt-0 relative">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,0,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
        <div className="p-4 md:p-8 flex-1 relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}