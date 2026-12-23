"use client";

import { createContext, useContext } from "react";

export interface DashboardUser {
  id?: string;
  name: string;
  email: string;
  role: string;
  assignedSites?: string[];
  assignedSiteDetails?: { _id: string; name: string }[];
}

export const UserContext = createContext<DashboardUser | null>(null);

export function useDashboardUser() {
  return useContext(UserContext);
}
