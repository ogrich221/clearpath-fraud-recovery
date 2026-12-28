import { createServerFn } from "@tanstack/react-start";

import { consultationSchema } from "./contact-schema";

export const submitConsultation = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => consultationSchema.parse(input))
  .handler(async ({ data }) => {
    const { name, email, scamType, message, website } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("consultation_requests")
      .insert({ id, name, email, scam_type: scamType, message });
    if (error) {
      console.error("consultation request not stored", error.message);
      return { ok: false as const };
    }
    if (website) return { ok: true as const }; // filled hidden field: stored, not emailed

    const { notifyOwner } = await import("@lovable.dev/email-js");
    const result = await notifyOwner(
      {
        subject: "New consultation request",
        text: `Name: ${name}\nEmail: ${email}\nType: ${scamType}\n\n${message}`,
        replyTo: email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `consultation-${id}` },
    );
    console.log("owner notification", JSON.stringify(result));
    return { ok: true as const };
  });
