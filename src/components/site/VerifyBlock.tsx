import { BadgeCheck, MapPin, Users } from "lucide-react";

import { REGISTERED_ADDRESS } from "@/content/site";

import { Missing } from "./Missing";

const ITEMS = [
  {
    icon: BadgeCheck,
    title: "Registration",
    body: "Look this number up yourself on the official register that issued it.",
    missing: "Registration number and issuing body",
    value: null,
  },
  {
    icon: MapPin,
    title: "Address",
    body: "Our registered address, so you know where we are and who you are dealing with.",
    missing: "Registered address",
    value: REGISTERED_ADDRESS,
  },
  {
    icon: Users,
    title: "Team and qualifications",
    body: "The people who would handle your case, and their relevant qualifications.",
    missing: "Team members and their qualifications",
    value: null,
  },
] as const;

export function VerifyBlock() {
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {ITEMS.map((item) => (
        <li key={item.title} className="rounded-2xl border bg-card p-7 shadow-soft">
          <span className="grid size-11 place-content-center rounded-xl bg-teal-wash text-teal-deep">
            <item.icon aria-hidden="true" className="size-5" />
          </span>
          <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
          <p className="mt-2 text-[0.975rem] text-muted-foreground">{item.body}</p>
          <div className="mt-5">
            {item.value ? (
              <p className="font-semibold text-teal-deep">{item.value}</p>
            ) : (
              <Missing block label={item.missing} />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
