import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";

import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { getClientServiceFee } from "@/lib/portal.functions";
import { EMPTY_SERVICE_FEE, parseServiceFee, type ServiceFeeState } from "@/lib/service-fee";

const SAMPLE_FEE: ServiceFeeState = {
  balance: 150,
  currency: "USD",
  updated_at: "2026-12-29T10:00:00Z",
  entries: [
    {
      id: "sample-fee-1",
      operation: "add",
      amount: 150,
      currency: "USD",
      description: "Fee for services",
      created_at: "2026-12-29T10:00:00Z",
      balance_after: 150,
    },
  ],
};

export function useServiceFee() {
  const { isSample, refresh } = usePortal();
  const loadFee = useServerFn(getClientServiceFee);
  const [serviceFee, setServiceFee] = useState<ServiceFeeState>(() =>
    isSample ? SAMPLE_FEE : EMPTY_SERVICE_FEE,
  );
  const [refreshing, setRefreshing] = useState(false);

  const refreshFee = useCallback(async () => {
    if (isSample) {
      setServiceFee(SAMPLE_FEE);
      return;
    }
    setRefreshing(true);
    try {
      const serverFee = await loadFee();
      const parsed = parseServiceFee(serverFee);
      setServiceFee((prev) => {
        if (prev.updated_at !== parsed.updated_at && parsed.updated_at !== null) {
          void refresh();
        }
        return parsed;
      });
    } catch {
      const { data: authData } = await supabase.auth.getUser();
      const raw = authData.user?.app_metadata?.["service_fee"];
      setServiceFee(parseServiceFee(raw));
    } finally {
      setRefreshing(false);
    }
  }, [isSample, loadFee, refresh]);

  useEffect(() => {
    void refreshFee();
    if (isSample || typeof window === "undefined") return;

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        void refreshFee();
      }
    };
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshFee();
      }
    }, 5_000);

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [isSample, refreshFee]);

  return { serviceFee, refreshing, refreshFee };
}
