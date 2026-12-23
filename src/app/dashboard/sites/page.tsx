"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Building2,
  MapPin,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Edit2,
  X,
  Loader2,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

interface SiteItem {
  _id: string;
  name: string;
  location: string;
  status: "Active" | "Completed";
  createdAt?: string;
}

export default function SitesManagementPage() {
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Active" | "Completed">("ALL");

  // Modal state for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<SiteItem | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<"Active" | "Completed">("Active");
  const [submitting, setSubmitting] = useState(false);

  const fetchSites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sites");
      const data = await res.json();
      if (res.ok) {
        setSites(data.sites || []);
      } else {
        toast.error(data.error || "Failed to load sites");
      }
    } catch {
      toast.error("Network error while loading sites");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  const openAddModal = () => {
    setEditingSite(null);
    setName("");
    setLocation("");
    setStatus("Active");
    setIsModalOpen(true);
  };

  const openEditModal = (site: SiteItem) => {
    setEditingSite(site);
    setName(site.name);
    setLocation(site.location || "");
    setStatus(site.status);
    setIsModalOpen(true);
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const method = editingSite ? "PUT" : "POST";
      const payload = editingSite
        ? { id: editingSite._id, name: name.trim(), location: location.trim(), status }
        : { name: name.trim(), location: location.trim() };

      const res = await fetch("/api/sites", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(editingSite ? "Site updated successfully" : "Project site added");
        setIsModalOpen(false);
        fetchSites();
      } else {
        toast.error(data.error || "Failed to save site");
      }
    } catch {
      toast.error("Network error while saving site");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (site: SiteItem) => {
    const nextStatus = site.status === "Active" ? "Completed" : "Active";
    try {
      const res = await fetch("/api/sites", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: site._id, status: nextStatus }),
      });
      if (res.ok) {
        toast.success(`Site marked as ${nextStatus}`);
        fetchSites();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to update status");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const filteredSites = sites.filter((s) => {
    if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.location || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalSites = sites.length;
  const activeCount = sites.filter((s) => s.status === "Active").length;
  const completedCount = sites.filter((s) => s.status === "Completed").length;

  const kpis = [
    {
      label: "Total Project Sites",
      value: String(totalSites),
      icon: Layers,
      color: "text-blue-500",
      bg: "bg-blue-500/10 border-blue-500/20",
    },
    {
      label: "Active Construction",
      value: String(activeCount),
      icon: Clock,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "Completed Projects",
      value: String(completedCount),
      icon: CheckCircle2,
      color: "text-purple-500",
      bg: "bg-purple-500/10 border-purple-500/20",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Building2 className="h-8 w-8 text-blue-500 drop-shadow-lg" />
            Sites &amp; Projects
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
            Manage construction sites, building locations, and project status.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/25 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add New Site
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {k.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                  {k.value}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${k.bg} ${k.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search site or building name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-medium outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
        >
          <option value="ALL" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
            All Statuses
          </option>
          <option value="Active" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
            Active Only
          </option>
          <option value="Completed" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
            Completed Only
          </option>
        </select>
      </div>

      {/* Sites Grid / List */}
      <div className="rounded-2xl bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            Loading project sites...
          </div>
        ) : filteredSites.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Building2 className="h-10 w-10 text-slate-400 mx-auto" />
            <p className="text-base font-bold text-slate-700 dark:text-slate-300">
              No project sites found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click &quot;Add New Site&quot; to register a building or construction project.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-white/5">
                  <th className="py-3.5 px-5">Site / Building Name</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 text-sm">
                {filteredSites.map((site) => (
                  <tr
                    key={site._id}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">
                      {site.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-medium">
                      {site.location ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          {site.location}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(site)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                          site.status === "Active"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/25"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {site.status}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(site)}
                        title="Edit Site"
                        className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-500/10 transition-colors cursor-pointer"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Site Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0B1121] rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700/50 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-500" />
                {editingSite ? "Edit Project Site" : "Add New Project Site"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-500/20 text-slate-500 hover:text-rose-600 dark:bg-slate-800 dark:text-slate-400 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Site / Building Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. DYVINA HEIGHT"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-medium outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Location / Address (Optional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Andheri West, Mumbai"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-medium outline-none focus:border-blue-500"
                />
              </div>

              {editingSite && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "Active" | "Completed")}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-medium outline-none focus:border-blue-500"
                  >
                    <option value="Active" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                      Active
                    </option>
                    <option value="Completed" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                      Completed
                    </option>
                  </select>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !name.trim()}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingSite ? "Update Site" : "Save Site"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
