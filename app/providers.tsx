"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { Tooltip } from "radix-ui";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { useStore } from "@/lib/store";
import { StateDialogHost } from "@/components/viewer/state-dialog";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } }),
  );
  const reduceMotion = useStore((s) => s.settings.reduceMotion);

  useEffect(() => {
    useStore.persist.rehydrate();
  }, []);

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
        <Tooltip.Provider delayDuration={250}>
          {children}
          <StateDialogHost />
          <Toaster
            position="bottom-center"
            offset={24}
            toastOptions={{ unstyled: true, classNames: { toast: "sp-toast", error: "sp-toast sp-toast--error", actionButton: "sp-toast__action" } }}
          />
        </Tooltip.Provider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
