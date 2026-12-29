import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Wordmark } from "@/components/site/Wordmark";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";

import { AdminSampleBanner } from "./ui";

const ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/users", label: "Users", icon: Users, exact: false },
  { to: "/admin/cases", label: "Cases", icon: FileText, exact: false },
  { to: "/admin/documents", label: "Documents", icon: FolderOpen, exact: false },
  { to: "/admin/messages", label: "Messages", icon: MessageSquare, exact: false },
  { to: "/admin/payments", label: "Payments", icon: CreditCard, exact: false },
  { to: "/admin/audit", label: "Audit Log", icon: ScrollText, exact: false },
  { to: "/admin/complaints", label: "Complaints", icon: TriangleAlert, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

const itemClass =
  "flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-[0.96rem] font-medium text-on-navy-muted transition-colors duration-200 hover:bg-on-navy/10 hover:text-on-navy data-[status=active]:bg-teal data-[status=active]:font-semibold data-[status=active]:text-navy";

/** Signed out automatically after this long without a click, key press or scroll. */
const IDLE_LIMIT_MS = 15 * 60 * 1000;

function Nav({ onNavigate, onLogOut }: { onNavigate?: () => void; onLogOut: () => void }) {
  return (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 overflow-y-auto">
      {ITEMS.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact, includeSearch: false }}
          className={itemClass}
          {...(onNavigate ? { onClick: onNavigate } : {})}
        >
          <item.icon aria-hidden="true" className="size-5 shrink-0" />
          {item.label}
        </Link>
      ))}
      <button type="button" onClick={onLogOut} className={`${itemClass} mt-auto cursor-pointer`}>
        <LogOut aria-hidden="true" className="size-5 shrink-0" />
        Log Out
      </button>
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const lastActive = useRef(Date.now());

  const logOut = useCallback(
    async (message?: string) => {
      setOpen(false);
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      if (message) toast.info(message);
      await navigate({ to: "/auth", replace: true });
    },
    [navigate, queryClient],
  );

  useEffect(() => {
    const touch = () => {
      lastActive.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    for (const name of events) window.addEventListener(name, touch, { passive: true });
    const timer = window.setInterval(() => {
      if (Date.now() - lastActive.current > IDLE_LIMIT_MS) {
        void logOut("You were signed out after 15 minutes without activity.");
      }
    }, 30_000);
    return () => {
      for (const name of events) window.removeEventListener(name, touch);
      window.clearInterval(timer);
    };
  }, [logOut]);

  const historyButton =
    "grid size-10 cursor-pointer place-content-center rounded-lg border bg-card text-foreground transition-colors duration-200 hover:bg-accent";

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="surface-navy sticky top-0 hidden h-screen flex-col gap-6 p-5 lg:flex">
        <div className="px-1.5 pt-1">
          <Wordmark onNavy />
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-on-navy/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-teal">
            <ShieldCheck aria-hidden="true" className="size-3.5" /> Admin
          </p>
        </div>
        <Nav onLogOut={() => void logOut()} />
      </aside>

      <div className="min-w-0">
        <header className="surface-navy sticky top-0 z-30 flex h-16 items-center justify-between gap-4 px-5 lg:hidden">
          <span className="flex items-center gap-3">
            <Wordmark onNavy />
            <span className="rounded-full bg-on-navy/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal">
              Admin
            </span>
          </span>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open admin menu"
                className="grid size-11 cursor-pointer place-content-center rounded-lg border border-on-navy/40 text-on-navy"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="surface-navy flex w-[85%] max-w-xs flex-col border-navy-line p-5">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <SheetDescription className="sr-only">Sections of the admin dashboard</SheetDescription>
              <div className="mt-8 flex min-h-0 flex-1 flex-col">
                <Nav onNavigate={() => setOpen(false)} onLogOut={() => void logOut()} />
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <div className="page-enter mx-auto max-w-6xl px-5 py-6 sm:px-8 lg:py-8">
          <div className="mb-6 flex items-center gap-2">
            <button type="button" aria-label="Go back" className={historyButton} onClick={() => router.history.back()}>
              <ArrowLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Go forward"
              className={historyButton}
              onClick={() => router.history.forward()}
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          <AdminSampleBanner />
          {children}
        </div>
      </div>
    </div>
  );
}
