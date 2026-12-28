import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";

import { SAMPLE_PORTAL_DATA, portalQuery, type PortalData } from "@/lib/portal-data";

interface PortalValue {
  /** The client's own records, or labelled sample data in the design preview. */
  data: PortalData;
  isSample: boolean;
  setSample: (value: boolean) => void;
  userId: string;
  email: string;
  refresh: () => Promise<void>;
}

const PortalContext = createContext<PortalValue | null>(null);

export function PortalProvider({
  userId,
  email,
  children,
}: {
  userId: string;
  email: string;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(portalQuery(userId, email));
  const [isSample, setSample] = useState(false);

  return (
    <PortalContext.Provider
      value={{
        data: isSample ? SAMPLE_PORTAL_DATA : data,
        isSample,
        setSample,
        userId,
        email,
        refresh: () => queryClient.invalidateQueries({ queryKey: ["portal", userId] }),
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal(): PortalValue {
  const value = useContext(PortalContext);
  if (!value) throw new Error("usePortal must be used inside the client area.");
  return value;
}
