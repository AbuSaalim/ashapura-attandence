"use client";

import Link from "next/link";
import AttendanceCard from "@/components/AttendanceCard";
import { FileClock, Building2, Package, Truck, ArrowRight } from "lucide-react";
import { useDashboardUser } from "@/context/UserContext";

export default function ProjectManagerDashboard() {
  const currentUser = useDashboardUser();
  const assignedSites = currentUser?.assignedSiteDetails || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center">
            <FileClock className="mr-3 h-8 w-8 text-blue-500 drop-shadow-lg" />
            Project Manager Workspace
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
            Mark your daily attendance and manage materials for your assigned site(s).
          </p>
        </div>

        {assignedSites.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {assignedSites.map((site) => (
              <span
                key={site._id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-bold"
              >
                <Building2 className="h-3.5 w-3.5" />
                {site.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <AttendanceCard showCalendarAction={false} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Link
          href="/dashboard/inventory"
          className="group rounded-2xl bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Site Inventory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                View stock, issue materials &amp; check alerts
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
        </Link>

        <Link
          href="/dashboard/vendor"
          className="group rounded-2xl bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
              <Truck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Vendor Entry
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Log supplier bills &amp; manage vendor dues
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
        </Link>
      </div>
    </div>
  );
}
