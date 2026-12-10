"use client";

import { useMutation } from "@tanstack/react-query";
import {
  exportForecast,
  type ExportFormat,
} from "@/services/export.service";
import type { ForecastView } from "@/types";

export function useExport(view: ForecastView) {
  return useMutation({
    mutationFn: (format: ExportFormat) => exportForecast(view, format),
  });
}
