import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  CreditCard,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Wordmark } from "@/components/site/Wordmark";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { recordActivity } from "@/lib/session";

import { HonestyNote, SampleBanner } from "./ui";

const ITEMS = [
  { to: "/portal", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/portal/case", label: "My Case", icon: FileText, exact: false },
  { to: "/portal/documents", label: "Documents", icon: FolderOpen, exact: false },
  { to: "/portal/messages", label: "Messages", icon: MessageSquare, exact: false },
  { to: "/portal/payments", label: "Payments", icon: CreditCard, exact: false },
  { to: "/portal/settings", label: "Settings", icon: Settings, exact: false },
] as const;

const itemClass =
  "flex h-12 w-full items-center gap-3 rounded-lg px-3.5 text-[0.98rem] font-medium text-on-navy-muted transition-colors duration-200 hover:bg-on-navy/10 hover:text-on-navy data-[status=active]:bg-teal data-[status=active]:font-semibold data-[status=active]:text-navy";

function Menu_({ onNavigate, onLogOut }: { onNavigate?: () => void; onLogOut: () => void }) {
  return (
    <nav aria-label="Client area" className="flex flex-1 flex-col gap-1">
      {ITEMS.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact }}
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

export function PortalShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleLogOut() {
    setOpen(false);
    await recordActivity("signed_out");
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="surface-navy sticky top-0 hidden h-screen flex-col gap-8 p-5 lg:flex">
        <Link to="/" aria-label="Fundora Recovery home" className="px-1.5 pt-1">
          <Wordmark onNavy />
        </Link>
        <Menu_ onLogOut={handleLogOut} />
      </aside>

      <div className="min-w-0">
        <header className="surface-navy sticky top-0 z-30 flex h-16 items-center justify-between gap-4 px-5 lg:hidden">
          <Link to="/" aria-label="Fundora Recovery home">
            <Wordmark onNavy />
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open client menu"
                className="grid size-11 cursor-pointer place-content-center rounded-lg border border-on-navy/40 text-on-navy"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="surface-navy flex w-[85%] max-w-xs flex-col border-navy-line p-5">
              <SheetTitle className="sr-only">Client menu</SheetTitle>
              <SheetDescription className="sr-only">Sections of your client area</SheetDescription>
              <div className="mt-8 flex flex-1 flex-col">
                <Menu_ onNavigate={() => setOpen(false)} onLogOut={handleLogOut} />
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <div className="page-enter mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
          <SampleBanner />
          {children}
          <HonestyNote />
        </div>
      </div>
    </div>
  );
}
