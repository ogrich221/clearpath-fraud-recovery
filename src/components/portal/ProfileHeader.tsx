import { Globe, Mail, MailCheck, Pencil, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { personalDetailsSchema } from "@/lib/claim-schema";
import { initials } from "@/lib/portal-data";

import { TextField, fieldErrors } from "./fields";
import { InlineError } from "./ui";

export function ProfileHeader() {
  const { data, isSample } = usePortal();
  const name = data.profile?.full_name.trim() || "Name not added yet";
  const details = [
    { icon: Mail, label: "Email", value: data.email },
    { icon: Phone, label: "Phone", value: data.profile?.phone || "Not added yet" },
    { icon: Globe, label: "Country", value: data.profile?.country || "Not added yet" },
  ];

  return (
    <section
      aria-label="Your profile"
      className="surface-navy hero-backdrop rounded-2xl p-5 shadow-soft sm:p-7"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div
          aria-hidden="true"
          className="grid size-16 shrink-0 place-content-center rounded-full bg-teal font-display text-xl font-bold text-navy"
        >
          {initials(data.profile?.full_name ?? "", data.email)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal">Your profile</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-on-navy/10 px-2.5 py-1 text-xs font-semibold text-on-navy">
              <MailCheck aria-hidden="true" className="size-3.5" />
              {isSample ? "Sample profile" : "Email confirmed"}
            </span>
          </div>
          <h2 className="mt-1 break-words text-2xl font-semibold">{name}</h2>
        </div>
        {isSample ? (
          <Button type="button" variant="outline-on-navy" className="h-11 self-start sm:self-center" disabled>
            <Pencil aria-hidden="true" /> Edit profile
          </Button>
        ) : (
          <EditProfile />
        )}
      </div>
      <dl className="mt-6 grid gap-4 border-t border-navy-line pt-5 sm:grid-cols-3">
        {details.map((item) => (
          <div key={item.label} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-2.5 rounded-xl bg-on-navy/5 p-3.5">
            <item.icon aria-hidden="true" className="mt-1 size-4 text-teal" />
            <div className="min-w-0">
              <dt className="text-sm text-on-navy-muted">{item.label}</dt>
              <dd className="truncate font-medium" title={item.value}>
                {item.value}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

function EditProfile() {
  const { data, userId, refresh } = usePortal();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState(data.profile?.full_name ?? "");
  const [phone, setPhone] = useState(data.profile?.phone ?? "");
  const [country, setCountry] = useState(data.profile?.country ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const parsed = personalDetailsSchema.safeParse({ fullName, phone, country });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: parsed.data.fullName, phone: parsed.data.phone, country: parsed.data.country })
      .eq("id", userId);
    setSaving(false);
    if (error) {
      setFailure("Your profile could not be saved. Please try again.");
      return;
    }
    await refresh();
    setOpen(false);
    toast.success("Profile saved.");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline-on-navy" className="h-11 self-start sm:self-center">
          <Pencil aria-hidden="true" /> Edit profile
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            These details are used only to contact you about your case. To change your email address, message
            your case officer.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <TextField
            id="profile-fullName"
            label="Full name"
            autoComplete="name"
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors["fullName"]}
          />
          <TextField
            id="profile-phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors["phone"]}
          />
          <TextField
            id="profile-country"
            label="Country"
            autoComplete="country-name"
            maxLength={60}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            error={errors["country"]}
          />
          <InlineError message={failure} />
          <DialogFooter>
            <Button type="submit" variant="cta" size="xl" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
