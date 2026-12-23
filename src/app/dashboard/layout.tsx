// src/app/dashboard/layout.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Settings, ShieldCheck,
  PenTool, HardHat, FileClock, Wallet, ClipboardList, CalendarDays,
  Truck, Package, Building2
} from "lucide-react";

import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import BottomNav from "@/components/dashboard/BottomNav";
import InstallAppModal from "@/components/InstallAppModal";
import { UserContext, DashboardUser } from "@/context/UserContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [currentUser, setCurrentUser] = useState<DashboardUser | null>(null);

  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.name) setCurrentUser(data);
      })
      .catch((err) => console.error("Failed to fetch user:", err));
  }, []);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (error) {
      console.error("Logout failed:", error);
      setIsLoggingOut(false);
    }
  };

  // DYNAMIC MENUS
  let navItems: any[] = [];
  if (currentUser) {
    const hrItems = [
      { name: "Overview", href: "/dashboard/hr", icon: LayoutDashboard },
      { name: "Staff", href: "/dashboard/hr/employees", icon: Users },
      { name: "Attendance", href: "/dashboard/hr/attendance", icon: FileClock },
      { name: "Leaves", href: "/dashboard/hr/leaves", icon: ClipboardList },
      { name: "Leave Allocation", href: "/dashboard/hr/leave-allocation", icon: PenTool },
      { name: "Holidays", href: "/dashboard/hr/holidays", icon: CalendarDays },
      { name: "Daily Wagers", href: "/dashboard/hr/daily-wagers", icon: HardHat },
      { name: "Payroll", href: "/dashboard/hr/payroll", icon: Wallet },
    ];

    const employeeItems = [
      { name: "My Workspace", isSection: true },
      { name: "Daily Punch", href: "/dashboard/employee", icon: FileClock },
      { name: "Attendance Calendar", href: "/dashboard/employee/calendar", icon: CalendarDays },
      { name: "Request Leave", href: "/dashboard/employee/leaves", icon: ClipboardList },
    ];

    const projectManagerItems = [
      { name: "My Workspace", isSection: true },
      { name: "Daily Punch", href: "/dashboard/project-manager", icon: FileClock },
      { name: "Attendance Calendar", href: "/dashboard/project-manager/calendar", icon: CalendarDays },
      { name: "Request Leave", href: "/dashboard/project-manager/leaves", icon: ClipboardList },
      { name: "Site & Stock", isSection: true },
      { name: "Vendor Entry", href: "/dashboard/vendor", icon: Truck },
      { name: "Site Inventory", href: "/dashboard/inventory", icon: Package },
    ];

    if (
      currentUser.role === "Super Admin" ||
      currentUser.role.includes("Super") ||
      currentUser.role.includes("Admin")
    ) {
      const superAdminItems = [
        { name: "Overview", href: "/dashboard/super-admin", icon: ShieldCheck },
        { name: "Users", href: "/dashboard/super-admin/manage-users", icon: Users },
      ];

      navItems = [
        { name: "System Admin", isSection: true },
        ...superAdminItems,
        { name: "HR Operations", isSection: true },
        ...hrItems.map((item, idx) => (idx === 0 ? { ...item, name: "HR Overview" } : item)),
        { name: "Site & Stock", isSection: true },
        { name: "Sites / Projects", href: "/dashboard/sites", icon: Building2 },
        { name: "Vendor Entry", href: "/dashboard/vendor", icon: Truck },
        { name: "Site Inventory", href: "/dashboard/inventory", icon: Package },
        { name: "Preferences", isSection: true },
        { name: "Settings", href: "/dashboard/super-admin/settings", icon: Settings },
      ];
    } else if (currentUser.role === "HR" || currentUser.role.includes("HR")) {
      navItems = [
        { name: "HR Operations", isSection: true },
        ...hrItems,
        { name: "Site & Stock", isSection: true },
        { name: "Vendor Entry", href: "/dashboard/vendor", icon: Truck },
        { name: "Site Inventory", href: "/dashboard/inventory", icon: Package },
      ];
    } else if (currentUser.role === "Project Manager") {
      navItems = projectManagerItems;
    } else {
      navItems = employeeItems;
    }
  }

  return (
    <UserContext.Provider value={currentUser}>
      <div className="relative h-screen w-full bg-slate-50 dark:bg-slate-950 flex overflow-hidden font-sans">
        {isSidebarOpen && (
          <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm lg:hidden transition-opacity" onClick={() => setIsSidebarOpen(false)} />
        )}

        {/* SIDEBAR FOR DESKTOP & MOBILE MENU */}
        <Sidebar
          isOpen={isSidebarOpen}
          isCollapsed={isCollapsed}
          setIsSidebarOpen={setIsSidebarOpen}
          setIsCollapsed={setIsCollapsed}
          currentUser={currentUser}
          navItems={navItems}
        />

        {/* Content Stream */}
        <div className="flex-1 flex flex-col min-w-0 h-screen relative">
          <Header
            setIsSidebarOpen={setIsSidebarOpen}
            handleLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />

          {/* 🚀 ADDED pb-24 padding at bottom so content doesn't hide behind mobile nav */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 custom-scrollbar">
            {children}
          </main>
        </div>

        {/* 🚀 NEW MOBILE BOTTOM NAV */}
        <BottomNav navItems={navItems} />

        {/* Custom Web App Install Prompt Modal */}
        <InstallAppModal />
      </div>
    </UserContext.Provider>
  );
}