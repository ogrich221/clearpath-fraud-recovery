import { describe, expect, it } from "vitest";

import { SAMPLE_PORTAL_DATA } from "@/lib/portal-data";
import { replyWaiting, teamUpdates } from "@/lib/portal-updates";

describe("updates shown to a client", () => {
  it("lists only what the team recorded, newest first, never the client's own messages", () => {
    const updates = teamUpdates(SAMPLE_PORTAL_DATA, 50);
    const clientBodies = SAMPLE_PORTAL_DATA.messages.filter((m) => m.sender === "client").map((m) => m.body);
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.some((update) => clientBodies.includes(update.detail))).toBe(false);
    expect(updates.map((update) => update.at)).toEqual([...updates.map((update) => update.at)].sort().reverse());
  });

  it("flags a waiting reply only when the newest message is from the case officer", () => {
    expect(replyWaiting([{ sender: "client" }, { sender: "officer" }])).toBe(true);
    expect(replyWaiting([{ sender: "officer" }, { sender: "client" }])).toBe(false);
    expect(replyWaiting([])).toBe(false);
  });
});
