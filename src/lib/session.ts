import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Whether this browser holds a session; drives the header's sign-in control. */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    return data.session !== null;
  },
  staleTime: 60_000,
});

export type AccountEvent =
  | "signed_in"
  | "signed_out"
  | "password_changed"
  | "data_downloaded";

/** Adds an entry to the client's activity log. A failed entry never blocks the action. */
export async function recordActivity(action: AccountEvent) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const { error } = await supabase.from("activity_log").insert({ user_id: data.user.id, action });
  if (error) console.error("activity not recorded", error.message);
}
