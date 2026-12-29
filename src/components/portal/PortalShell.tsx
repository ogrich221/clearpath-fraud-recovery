import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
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
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { clearPinUnlocked } from "@/lib/pin-gate";
import { initials } from "@/lib/portal-data";
import { replyWaiting } from "@/lib/portal-updates";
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

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = usePortal();
  const openSteps = data.steps.filter((step) => step.completed_at === null).length;
  const badges: Partial<Record<(typeof ITEMS)[number]["to"], string>> = {
    ...(replyWaiting(data.messages) ? { "/portal/messages": "New reply" } : {}),
    ...(openSteps > 0 ? { "/portal/case": `${openSteps} to do` } : {}),
  };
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
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {badges[item.to] ? (
            <span className="shrink-0 rounded-full bg-on-navy/15 px-2 py-0.5 text-xs font-semibold text-current">
              {badges[item.to]}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

function AccountSummary() {
  const { data } = usePortal();
  const name = data.profile?.full_name.trim() || "Your profile";
  const avatarUrl = data.profile?.avatar_url;
  return (
    <div className="rounded-xl border border-navy-line bg-on-navy/5 p-3.5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="size-10 shrink-0 rounded-full object-cover ring-2 ring-teal/50"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-content-center rounded-full bg-teal font-display text-sm font-bold text-navy"
          >
            {initials(data.profile?.full_name ?? "", data.email)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold text-on-navy">{name}</p>
          <p className="truncate text-sm text-on-navy-muted" title={data.email}>
            {data.email}
          </p>
        </div>
      </div>
    </div>
  );
}

function HelpCard() {
  return (
    <div className="rounded-xl bg-on-navy/5 p-4">
      <p className="flex items-center gap-2 font-semibold text-on-navy">
        <CircleHelp aria-hidden="true" className="size-5 text-teal" /> Need a hand?
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-on-navy-muted">
        Ask our team about your account or the next step in your case.
      </p>
      <Link to="/contact" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-teal underline-offset-4 hover:underline">
        Contact the team <ArrowUpRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

function LogOutButton({ onLogOut }: { onLogOut: () => void }) {
  return (
    <button type="button" onClick={onLogOut} className={`${itemClass} cursor-pointer`}>
      <LogOut aria-hidden="true" className="size-5 shrink-0" />
      Log out
    </button>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = ITEMS.find((item) =>
    item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
  ) ?? ITEMS[0];

  async function handleLogOut() {
    setOpen(false);
    clearPinUnlocked();
    await recordActivity("signed_out");
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const breadcrumb = (
    <div className="flex min-w-0 items-center gap-1.5 text-sm">
      <Link to="/portal" className="shrink-0 font-medium text-current opacity-80 underline-offset-4 hover:underline hover:opacity-100">
        Client area
      </Link>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-current opacity-60" />
      <span className="truncate font-semibold">{current.label}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="surface-navy sticky top-0 hidden h-screen flex-col gap-6 overflow-y-auto p-5 lg:flex">
        <div>
          <Link to="/" aria-label="Fundora Recovery home" className="inline-block px-1.5 pt-1">
            <Wordmark onNavy />
          </Link>
          <p className="mt-2 px-1.5 text-sm font-medium text-on-navy-muted">Your secure client area</p>
        </div>
        <AccountSummary />
        <Navigation />
        <HelpCard />
        <LogOutButton onLogOut={handleLogOut} />
      </aside>

      <div className="min-w-0">
        <header className="surface-navy sticky top-0 z-30 lg:hidden">
          <div className="flex h-16 items-center justify-between gap-4 px-5">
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
              <SheetContent side="left" className="surface-navy flex w-[85%] max-w-xs flex-col gap-5 overflow-y-auto border-navy-line p-5">
                <SheetTitle className="sr-only">Client menu</SheetTitle>
                <SheetDescription className="sr-only">Sections of your client area</SheetDescription>
                <div className="mt-8 flex flex-1 flex-col gap-5">
                  <AccountSummary />
                  <Navigation onNavigate={() => setOpen(false)} />
                  <HelpCard />
                  <LogOutButton onLogOut={handleLogOut} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
          <div className="border-t border-navy-line bg-navy-soft px-5 py-2.5 text-on-navy">
            {breadcrumb}
          </div>
        </header>

        <header className="sticky top-0 z-20 hidden h-20 items-center justify-between gap-6 border-b bg-card/95 px-8 backdrop-blur lg:flex">
          {breadcrumb}
          <div className="flex shrink-0 items-center gap-5 text-sm font-semibold">
            <Link to="/contact" className="text-teal-deep underline-offset-4 hover:underline">
              Need help?
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Visit website <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </header>

        <div className="page-enter mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
          <SampleBanner />
          {children}
          <HonestyNote />
        </div>
      </div>
    </div>
  );
}
