"use client";

import { useState, useEffect } from "react";
import { BS_MONTH_NAMES, adStringToBsString } from "@/lib/nepali-date";

export type CalendarMode = "AD" | "BS";

export const CALENDAR_STORAGE_KEY = "ims_date_calendar_mode";
export const CALENDAR_MODE_EVENT = "ims-calendar-mode-change";

export function getStoredCalendarMode(): CalendarMode {
  if (typeof window === "undefined") return "AD";
  return window.localStorage.getItem(CALENDAR_STORAGE_KEY) === "BS" ? "BS" : "AD";
}

export function setGlobalCalendarMode(next: CalendarMode) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CALENDAR_STORAGE_KEY, next);
    window.dispatchEvent(new Event(CALENDAR_MODE_EVENT));
  }
}

export function useCalendarMode(): [CalendarMode, (next: CalendarMode) => void] {
  const [mode, setMode] = useState<CalendarMode>("AD");

  useEffect(() => {
    setMode(getStoredCalendarMode());
    const handleSync = () => setMode(getStoredCalendarMode());
    window.addEventListener(CALENDAR_MODE_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(CALENDAR_MODE_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  return [mode, setGlobalCalendarMode];
}

export function formatDateForMode(
  adDate: string | null | undefined,
  mode: CalendarMode,
  format: "iso" | "short" = "iso"
): string {
  if (!adDate) return "—";
  const clean = adDate.split("T")[0];

  if (mode === "BS") {
    const bs = adStringToBsString(clean);
    if (!bs) return clean;
    if (format === "short") {
      const [y, m, d] = bs.split("-").map(Number);
      const monthName = BS_MONTH_NAMES[m - 1];
      if (monthName) {
        return `${monthName} ${d}, ${y}`;
      }
    }
    return bs;
  }

  if (format === "short") {
    const d = new Date(`${clean}T00:00:00`);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }

  return clean;
}

export function FormattedDate({
  date,
  format = "iso",
  fallback = "—",
}: {
  date?: string | null;
  format?: "iso" | "short";
  fallback?: string;
}) {
  const [mode] = useCalendarMode();
  if (!date) return <>{fallback}</>;
  return <>{formatDateForMode(date, mode, format)}</>;
}
