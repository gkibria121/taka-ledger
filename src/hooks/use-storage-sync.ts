"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { descriptionKeys, entryKeys } from "@/lib/query-keys";
import { STORAGE_KEYS } from "@/services/storage";

/** Keep open tabs in sync when another tab changes local storage. */
export function useStorageSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === STORAGE_KEYS.entries) {
        void queryClient.invalidateQueries({ queryKey: entryKeys.all });
      }
      if (event.key === null || event.key === STORAGE_KEYS.descriptions) {
        void queryClient.invalidateQueries({ queryKey: descriptionKeys.all });
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [queryClient]);
}
