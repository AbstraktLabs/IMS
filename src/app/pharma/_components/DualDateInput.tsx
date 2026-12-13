"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  NepaliDate,
  BS_MONTH_NAMES,
  adStringToBsString,
  bsStringToAdString,
  getBsMonthDays,
  getBsMonthStartWeekday,
} from "@/lib/nepali-date";
import { CalendarMode, useCalendarMode } from "./CalendarMode";

export type { CalendarMode };

interface DualDateInputProps {
  value: string; // Canonical AD "YYYY-MM-DD"
  onChange: (adDate: string) => void;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  showHint?: boolean;
  showToggle?: boolean;
  placeholder?: string;
  title?: string;
}

export function DualDateInput({
  value,
  onChange,
  className = "",
  required = false,
  disabled = false,
  showHint = true,
  showToggle = true,
  placeholder,
  title,
}: DualDateInputProps) {
  const [globalMode] = useCalendarMode();
  const [mode, setMode] = useState<CalendarMode>(globalMode);
  const [bsText, setBsText] = useState<string>(() => adStringToBsString(value));
  const [bsInvalid, setBsInvalid] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const todayBs = useMemo(() => {
    const t = new NepaliDate();
    return { year: t.getYear(), month0: t.getMonth(), day: t.getDate() };
  }, []);

  const [viewYear, setViewYear] = useState<number>(todayBs.year);
  const [viewMonth0, setViewMonth0] = useState<number>(todayBs.month0);

  // Sync local mode whenever the global sidebar mode changes
  useEffect(() => {
    setMode(globalMode);
    setPickerOpen(false);
    setBsInvalid(false);
  }, [globalMode]);

  // Keep bsText synced when external AD value changes
  useEffect(() => {
    const converted = adStringToBsString(value);
    setBsText(converted);
    setBsInvalid(false);
  }, [value]);

  function toggleMode(next: CalendarMode) {
    setMode(next);
    setPickerOpen(false);
    setBsInvalid(false);
    if (next === "BS") {
      setBsText(adStringToBsString(value));
    }
  }

  function handleBsInputChange(raw: string) {
    const normalized = raw.replace(/\//g, "-");
    setBsText(normalized);

    if (!normalized.trim()) {
      setBsInvalid(false);
      onChange("");
      return;
    }

    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(normalized.trim())) {
      const ad = bsStringToAdString(normalized);
      if (ad) {
        setBsInvalid(false);
        onChange(ad);
      } else {
        setBsInvalid(true);
      }
    } else {
      setBsInvalid(false);
    }
  }

  function handleBsInputBlur() {
    if (!bsText.trim()) return;
    const ad = bsStringToAdString(bsText);
    if (ad) {
      setBsInvalid(false);
      setBsText(adStringToBsString(ad));
      onChange(ad);
    } else {
      setBsInvalid(true);
    }
  }

  function openBsCalendar() {
    if (disabled) return;
    if (!pickerOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const popoverHeight = 290;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow >= popoverHeight || spaceBelow >= rect.top
          ? rect.bottom + 4
          : Math.max(8, rect.top - popoverHeight - 4);
      const left = Math.min(rect.left, Math.max(8, window.innerWidth - 280));
      setCoords({ top, left });

      // Center calendar on current bsText/value if valid, else today
      const currentBs = adStringToBsString(value);
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(currentBs);
      if (m) {
        setViewYear(Number(m[1]));
        setViewMonth0(Number(m[2]) - 1);
      } else {
        setViewYear(todayBs.year);
        setViewMonth0(todayBs.month0);
      }
      setPickerOpen(true);
    } else {
      setPickerOpen(false);
    }
  }

  function selectBsDay(day: number) {
    const str = `${viewYear}-${String(viewMonth0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const ad = bsStringToAdString(str);
    if (ad) {
      setBsText(str);
      setBsInvalid(false);
      onChange(ad);
    }
    setPickerOpen(false);
  }

  function prevMonth() {
    if (viewMonth0 === 0) {
      setViewYear((y) => Math.max(1975, y - 1));
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth0 === 11) {
      setViewYear((y) => Math.min(2099, y + 1));
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
  }

  const daysInMonth = useMemo(() => getBsMonthDays(viewYear, viewMonth0), [viewYear, viewMonth0]);
  const startWeekday = useMemo(
    () => getBsMonthStartWeekday(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const selectedBsParts = useMemo(() => {
    const currentBs = adStringToBsString(value);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(currentBs);
    if (!m) return null;
    return { year: Number(m[1]), month0: Number(m[2]) - 1, day: Number(m[3]) };
  }, [value]);

  const equivalentText = useMemo(() => {
    if (mode === "AD") {
      const bs = adStringToBsString(value);
      return bs ? `BS: ${bs}` : "";
    }
    if (bsInvalid) return "Invalid BS date";
    return value ? `AD: ${value}` : "";
  }, [mode, value, bsInvalid]);

  const baseInputCls =
    className ||
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-300 focus:border-[#044d73] focus:outline-none focus:ring-1 focus:ring-[#044d73]";

  return (
    <div>
      <div ref={triggerRef} className="flex items-stretch gap-1.5">
        {mode === "AD" ? (
          <input
            type="date"
            value={value}
            required={required}
            disabled={disabled}
            title={title}
            onChange={(e) => onChange(e.target.value)}
            className={`${baseInputCls} flex-1 min-w-0`}
          />
        ) : (
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={bsText}
              required={required}
              disabled={disabled}
              title={title}
              placeholder={placeholder || "YYYY-MM-DD (BS)"}
              onChange={(e) => handleBsInputChange(e.target.value)}
              onBlur={handleBsInputBlur}
              className={`${baseInputCls} pr-8 font-mono ${
                bsInvalid ? "border-red-400 focus:border-red-500 focus:ring-red-500" : ""
              }`}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={openBsCalendar}
              title="Open BS Calendar"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-[#044d73] hover:bg-slate-100 transition-colors"
            >
              <Calendar className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* AD / BS Toggle */}
        {showToggle && (
          <div
            className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5 self-stretch items-center"
            role="group"
            aria-label="Calendar mode"
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => toggleMode("AD")}
              className={`px-2 py-1 text-[11px] font-bold rounded-md transition-all ${
                mode === "AD"
                  ? "bg-[#044d73] text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              AD
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => toggleMode("BS")}
              className={`px-2 py-1 text-[11px] font-bold rounded-md transition-all ${
                mode === "BS"
                  ? "bg-[#044d73] text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              BS
            </button>
          </div>
        )}
      </div>

      {showHint && equivalentText && (
        <p
          className={`mt-1 text-[11px] font-mono ${
            bsInvalid ? "text-red-500 font-sans font-medium" : "text-slate-400"
          }`}
        >
          {equivalentText}
        </p>
      )}

      {/* BS Calendar Popover */}
      {pickerOpen && coords && (
        <>
          <div className="fixed inset-0 z-[120]" onClick={() => setPickerOpen(false)} />
          <div
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className="fixed z-[121] w-68 rounded-xl border border-slate-200 bg-white p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1">
                <select
                  value={viewMonth0}
                  onChange={(e) => setViewMonth0(Number(e.target.value))}
                  className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-700 focus:border-[#044d73] focus:outline-none"
                >
                  {BS_MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-700 focus:border-[#044d73] focus:outline-none"
                >
                  {Array.from({ length: 31 }, (_, i) => todayBs.year - 15 + i).map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-bold text-slate-400 mb-1">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
              {Array.from({ length: startWeekday }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const isSelected =
                  selectedBsParts?.year === viewYear &&
                  selectedBsParts?.month0 === viewMonth0 &&
                  selectedBsParts?.day === day;
                const isToday =
                  todayBs.year === viewYear &&
                  todayBs.month0 === viewMonth0 &&
                  todayBs.day === day;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => selectBsDay(day)}
                    className={`h-7 w-full rounded-md text-xs font-medium transition-colors ${
                      isSelected
                        ? "bg-[#044d73] text-white font-bold"
                        : isToday
                          ? "bg-[#044d73]/10 text-[#044d73] font-bold hover:bg-[#044d73]/20"
                          : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setViewYear(todayBs.year);
                  setViewMonth0(todayBs.month0);
                  const str = `${todayBs.year}-${String(todayBs.month0 + 1).padStart(2, "0")}-${String(todayBs.day).padStart(2, "0")}`;
                  const ad = bsStringToAdString(str);
                  if (ad) {
                    setBsText(str);
                    setBsInvalid(false);
                    onChange(ad);
                  }
                  setPickerOpen(false);
                }}
                className="text-[11px] font-semibold text-[#044d73] hover:underline"
              >
                Today ({todayBs.year}-{String(todayBs.month0 + 1).padStart(2, "0")}-
                {String(todayBs.day).padStart(2, "0")})
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-[11px] text-slate-400 hover:text-slate-600"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
