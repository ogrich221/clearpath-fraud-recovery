/** Emails the business owner. A failed email never fails the client's action. */
export async function tellOwner(subject: string, text: string, idempotencyKey: string) {
  try {
    const { notifyOwner } = await import("@lovable.dev/email-js");
    const result = await notifyOwner(
      { subject, text },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey },
    );
    console.log("owner notification", JSON.stringify(result));
  } catch (error) {
    console.error("owner notification failed", error instanceof Error ? error.message : error);
  }
}
