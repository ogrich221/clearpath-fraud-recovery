import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NAV_LINKS } from "@/content/site";
import { sessionQuery } from "@/lib/session";

import { Wordmark } from "./Wordmark";

const navLinkClass =
  "rounded-md px-3 py-2 text-[0.95rem] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground data-[status=active]:text-foreground data-[status=active]:underline data-[status=active]:decoration-teal data-[status=active]:decoration-2 data-[status=active]:underline-offset-8";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  // Follows the session: signed-in clients get a way back into their client area.
  const { data: signedIn } = useQuery(sessionQuery);
  const account = signedIn
    ? ({ to: "/portal", label: "My client area" } as const)
    : ({ to: "/auth", label: "Client sign in" } as const);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="Fundora Recovery home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden items-center lg:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.to} to={link.to} className={navLinkClass}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to={account.to}
            className="hidden rounded-md px-3 py-2 text-[0.95rem] font-semibold text-teal-deep underline-offset-4 hover:underline md:inline-flex"
          >
            {account.label}
          </Link>
          <Button asChild variant="cta" className="hidden h-11 px-5 text-[0.95rem] sm:inline-flex">
            <Link to="/contact">Request a Consultation</Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="size-11 lg:hidden" aria-label="Open menu">
                <Menu aria-hidden="true" className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85%] max-w-sm">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <nav aria-label="Mobile" className="mt-8 flex flex-col">
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="border-b py-4 text-lg font-medium"
                >
                  Home
                </Link>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setOpen(false)}
                    className="border-b py-4 text-lg font-medium data-[status=active]:text-teal-deep"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to={account.to}
                  onClick={() => setOpen(false)}
                  className="border-b py-4 text-lg font-semibold text-teal-deep"
                >
                  {account.label}
                </Link>
                <Button asChild variant="cta" size="xl" className="mt-8">
                  <Link to="/start-claim" onClick={() => setOpen(false)}>
                    Start your claim
                  </Link>
                </Button>
                <Button asChild variant="outline" size="xl" className="mt-3">
                  <Link to="/contact" onClick={() => setOpen(false)}>
                    Request a Consultation
                  </Link>
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
