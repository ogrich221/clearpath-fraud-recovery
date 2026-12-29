import { Camera, Eye, EyeOff, Globe, KeyRound, Mail, MailCheck, Pencil, Phone, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { personalDetailsSchema, profilePinSchema } from "@/lib/claim-schema";
import { initials } from "@/lib/portal-data";

import { FieldShell, TextField, fieldClass, fieldErrors } from "./fields";
import { CountryField } from "./CountryField";
import { InlineError } from "./ui";

const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 192;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;
  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function ProfileHeader() {
  const { data, isSample } = usePortal();
  const [pinVisible, setPinVisible] = useState(false);
  const [metaFallback, setMetaFallback] = useState<{ pin: string; avatar: string }>({ pin: "", avatar: "" });

  useEffect(() => {
    if (isSample) return;
    void supabase.auth.getUser().then(({ data: authData }) => {
      const meta = authData.user?.user_metadata ?? {};
      setMetaFallback({
        pin: typeof meta["profile_pin"] === "string" ? meta["profile_pin"] : "",
        avatar: typeof meta["avatar_url"] === "string" ? meta["avatar_url"] : "",
      });
    });
  }, [isSample, data.profile]);

  const name = data.profile?.full_name.trim() || "Name not added yet";
  const avatarUrl = data.profile?.avatar_url || metaFallback.avatar;
  const savedPin = data.profile?.profile_pin || metaFallback.pin;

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
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="size-16 shrink-0 rounded-full object-cover ring-2 ring-teal/60"
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid size-16 shrink-0 place-content-center rounded-full bg-teal font-display text-xl font-bold text-navy"
          >
            {initials(data.profile?.full_name ?? "", data.email)}
          </div>
        )}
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

      <dl className="mt-6 grid gap-4 border-t border-navy-line pt-5 sm:grid-cols-2 lg:grid-cols-4">
        {details.map((item) => (
          <div
            key={item.label}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-2.5 rounded-xl bg-on-navy/5 p-3.5"
          >
            <item.icon aria-hidden="true" className="mt-1 size-4 text-teal" />
            <div className="min-w-0">
              <dt className="text-sm text-on-navy-muted">{item.label}</dt>
              <dd className="truncate font-medium" title={item.value}>
                {item.value}
              </dd>
            </div>
          </div>
        ))}

        {/* Check 6-digit PIN inside user profile */}
        <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl bg-on-navy/5 p-3.5">
          <KeyRound aria-hidden="true" className="size-4 text-teal" />
          <div className="min-w-0">
            <dt className="text-sm text-on-navy-muted">Profile PIN</dt>
            <dd className="font-mono font-semibold tracking-[0.2em]">
              {savedPin ? (pinVisible ? savedPin : "••••••") : "Not set"}
            </dd>
          </div>
          {savedPin ? (
            <button
              type="button"
              onClick={() => setPinVisible((prev) => !prev)}
              aria-label={pinVisible ? "Hide profile PIN" : "Show profile PIN"}
              className="inline-flex size-8 items-center justify-center rounded-lg text-teal hover:bg-on-navy/10"
            >
              {pinVisible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            </button>
          ) : null}
        </div>
      </dl>
    </section>
  );
}

function EditProfile() {
  const { data, userId, refresh } = usePortal();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState(data.profile?.full_name ?? "");
  const [phone, setPhone] = useState(data.profile?.phone ?? "");
  const [country, setCountry] = useState(data.profile?.country ?? "");
  const [profilePin, setProfilePin] = useState(data.profile?.profile_pin ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(data.profile?.avatar_url ?? "");
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setFullName(data.profile?.full_name ?? "");
      setPhone(data.profile?.phone ?? "");
      setCountry(data.profile?.country ?? "");
      setProfilePin(data.profile?.profile_pin ?? "");
      setAvatarFile(null);
      setAvatarPreview(data.profile?.avatar_url ?? "");
      setRemoveAvatar(false);
      setErrors({});
      setFailure(null);
    }
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      setFailure("Please choose a PNG, JPG, or WEBP image for your profile picture.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setFailure("Profile pictures must be 2 MB or smaller.");
      return;
    }
    setFailure(null);
    setAvatarFile(file);
    setRemoveAvatar(false);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const parsed = personalDetailsSchema.safeParse({ fullName, phone, country });
    const pinResult = profilePin ? profilePinSchema.safeParse(profilePin) : null;
    if (!parsed.success || (pinResult && !pinResult.success)) {
      const nextErrors = parsed.success ? {} : fieldErrors(parsed.error.issues);
      if (pinResult && !pinResult.success) {
        nextErrors["profilePin"] = pinResult.error.issues[0]?.message ?? "Please enter a 6-digit numeric PIN.";
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSaving(true);

    let nextAvatarUrl = removeAvatar ? "" : (data.profile?.avatar_url ?? "");
    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${userId}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("profile-avatars")
        .upload(path, avatarFile, { upsert: true, contentType: avatarFile.type });
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from("profile-avatars").getPublicUrl(path);
        nextAvatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      } else {
        try {
          nextAvatarUrl = await resizeAvatarToDataUrl(avatarFile);
        } catch {
          setSaving(false);
          setFailure("Your profile picture could not be saved. Please try a smaller image.");
          return;
        }
      }
    }

    await supabase.auth.updateUser({
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
        country: parsed.data.country,
        avatar_url: nextAvatarUrl,
        ...(pinResult?.success ? { profile_pin: pinResult.data } : {}),
      },
    });

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
        country: parsed.data.country,
        avatar_url: nextAvatarUrl,
        ...(pinResult?.success ? { profile_pin: pinResult.data } : {}),
      })
      .eq("id", userId);

    if (error && (error.message.includes("avatar_url") || error.message.includes("profile_pin"))) {
      const fallback = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          country: parsed.data.country,
        })
        .eq("id", userId);
      setSaving(false);
      if (fallback.error) {
        setFailure("Your profile could not be saved. Please try again.");
        return;
      }
    } else {
      setSaving(false);
      if (error) {
        setFailure("Your profile could not be saved. Please try again.");
        return;
      }
    }
    await refresh();
    setOpen(false);
    toast.success("Profile saved.");
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline-on-navy" className="h-11 self-start sm:self-center">
          <Pencil aria-hidden="true" /> Edit profile
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Update your photo, contact details, or 6-digit profile PIN. To change your email address,
            message your case officer.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Profile picture editor */}
          <div>
            <Label className="text-base font-semibold">Profile picture</Label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {avatarPreview && !removeAvatar ? (
                <img
                  src={avatarPreview}
                  alt="Profile preview"
                  className="size-16 rounded-full object-cover ring-2 ring-border"
                />
              ) : (
                <div className="grid size-16 place-content-center rounded-full bg-teal-wash font-display text-lg font-bold text-teal-deep">
                  {initials(fullName || data.profile?.full_name || "", data.email)}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="sr-only"
                  aria-label="Upload profile picture"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera aria-hidden="true" className="size-4" />{" "}
                  {avatarPreview && !removeAvatar ? "Change photo" : "Upload photo"}
                </Button>
                {avatarPreview && !removeAvatar ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAvatarFile(null);
                      setAvatarPreview("");
                      setRemoveAvatar(true);
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-4" /> Remove
                  </Button>
                ) : null}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">PNG, JPG, or WEBP up to 2 MB.</p>
          </div>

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
          <CountryField
            id="profile-country"
            label="Country"
            value={country}
            onChange={setCountry}
            error={errors["country"]}
          />
          <FieldShell
            id="profile-pin"
            label="6-digit Profile PIN"
            hint="Used to unlock your profile after sign-in."
            error={errors["profilePin"]}
          >
            <Input
              id="profile-pin"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={profilePin}
              onChange={(e) => setProfilePin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={`${fieldClass} font-mono tracking-[0.25em]`}
            />
          </FieldShell>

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
