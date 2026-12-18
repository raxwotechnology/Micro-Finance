"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Plus, RefreshCw, Trash2, CheckCircle2, Clock } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

const WEEK_DAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

interface HolidayItem {
  _id: string;
  date: string;
  title: string;
  type: "public" | "company";
  notes?: string;
  scheduleShifted: boolean;
  shiftedLoansCount: number;
  shiftedInstallmentsCount: number;
}

export default function AdminHolidaysPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingRules, setSavingRules] = useState(false);
  const [shiftingId, setShiftingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  // Add holiday form state
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"company" | "public">("company");
  const [notes, setNotes] = useState("");
  const [autoShift, setAutoShift] = useState(true);

  // Holiday rules state (separate from System Settings)
  const [weeklyOffDays, setWeeklyOffDays] = useState<number[]>([]);
  const [autoShiftSchedulesOnDisburse, setAutoShiftSchedulesOnDisburse] =
    useState(true);
  const [excludeHolidaysFromArrears, setExcludeHolidaysFromArrears] =
    useState(true);

  const fetchHolidays = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/holidays`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load holidays");
      setHolidays(data.holidays || []);
      if (data.config) {
        setWeeklyOffDays(data.config.weeklyOffDays || []);
        setAutoShiftSchedulesOnDisburse(
          data.config.autoShiftSchedulesOnDisburse ?? true
        );
        setExcludeHolidaysFromArrears(
          data.config.excludeHolidaysFromArrears ?? true
        );
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to load company holidays");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !title.trim()) {
      showToast("error", "Please select a date and enter a holiday title.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`${apiUrl}/holidays`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          title: title.trim(),
          type,
          notes: notes.trim() || undefined,
          autoShift,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add holiday");

      showToast("success", data.message || "Holiday added");
      setDate("");
      setTitle("");
      setNotes("");
      await fetchHolidays();
    } catch (err: any) {
      showToast("error", err.message || "Failed to add holiday");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRules = async () => {
    try {
      setSavingRules(true);
      const res = await fetch(`${apiUrl}/holidays`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weeklyOffDays,
          autoShiftSchedulesOnDisburse,
          excludeHolidaysFromArrears,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save rules");
      showToast("success", "Holiday rules updated");
    } catch (err: any) {
      showToast("error", err.message || "Failed to update holiday rules");
    } finally {
      setSavingRules(false);
    }
  };

  const handleShiftSchedules = async (id: string) => {
    try {
      setShiftingId(id);
      const res = await fetch(`${apiUrl}/holidays/${id}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to shift schedules");
      showToast("success", data.message || "Schedules shifted forward");
      await fetchHolidays();
    } catch (err: any) {
      showToast("error", err.message || "Failed to shift schedules");
    } finally {
      setShiftingId(null);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      const res = await fetch(`${apiUrl}/holidays/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete holiday");
      showToast("success", "Holiday removed");
      setHolidays((prev) => prev.filter((h) => h._id !== id));
    } catch (err: any) {
      showToast("error", err.message || "Failed to remove holiday");
    }
  };

  const toggleWeekDay = (day: number) => {
    setWeeklyOffDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const formatDayName = (dateStr: string) => {
    const parsed = new Date(`${dateStr}T00:00:00`);
    return Number.isNaN(parsed.getTime())
      ? ""
      : parsed.toLocaleDateString("en-US", { weekday: "short" });
  };

  return (
    <DashboardShell
      title="Company Holidays"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-4">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Company Holidays</span>
      </p>

      {feedback && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column: Add Holiday & Rules */}
        <div className="space-y-5">
          <form
            onSubmit={handleAddHoliday}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Add Holiday Date
                </h2>
                <p className="text-xs text-slate-500">
                  No collections & no arrears counted
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Holiday Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Holiday Name / Reason
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Poya Day, Company Holiday"
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Type
              </label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value === "public" ? "public" : "company")
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              >
                <option value="company">Company Holiday</option>
                <option value="public">Public / Mercantile Holiday</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoShift}
                onChange={(e) => setAutoShift(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>
                Automatically shift unpaid loan schedules forward by 1 working
                day
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 px-4 transition disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {submitting ? "Adding & Shifting..." : "Add Holiday"}
            </button>
          </form>

          {/* Weekly Off & Arrears Exclusion Rules */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Weekly Off & Schedule Rules
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Recurring non-collection days
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Weekly Off Days
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_DAYS.map((d) => {
                  const active = weeklyOffDays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleWeekDay(d.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        active
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoShiftSchedulesOnDisburse}
                  onChange={(e) =>
                    setAutoShiftSchedulesOnDisburse(e.target.checked)
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>
                  Skip holidays & weekly offs when generating schedules on loan
                  disbursement
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeHolidaysFromArrears}
                  onChange={(e) =>
                    setExcludeHolidaysFromArrears(e.target.checked)
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>
                  Exclude holidays & weekly offs from arrears and late interest
                  days
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleSaveRules}
              disabled={savingRules}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 px-4 transition disabled:opacity-60"
            >
              {savingRules ? "Saving Rules..." : "Save Holiday Rules"}
            </button>
          </div>
        </div>

        {/* Right column: Declared Holidays List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Declared Holidays ({holidays.length})
              </h2>
              <p className="text-xs text-slate-500">
                Non-collection dates excluded from arrears and schedule due
                dates
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Loading holidays...
            </div>
          ) : holidays.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">
                No company holidays declared yet
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Add a holiday date on the left to pause collections and shift
                due dates forward.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {holidays.map((h) => (
                <div
                  key={h._id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {h.date}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        ({formatDayName(h.date)})
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          h.type === "public"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-teal-50 text-teal-700 border border-teal-200"
                        }`}
                      >
                        {h.type === "public" ? "Public" : "Company"}
                      </span>
                      {h.scheduleShifted ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Shifted ({h.shiftedInstallmentsCount} inst /{" "}
                          {h.shiftedLoansCount} loans)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                          <Clock className="w-3 h-3" />
                          Not shifted
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-800 font-medium">
                      {h.title}
                    </p>
                    {h.notes && (
                      <p className="text-xs text-slate-500">{h.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleShiftSchedules(h._id)}
                      disabled={shiftingId === h._id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          shiftingId === h._id ? "animate-spin" : ""
                        }`}
                      />
                      Shift Schedules
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHoliday(h._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                      title="Delete holiday"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
