// src/app/dashboard/page.tsx
import { cookies } from "next/headers";
import * as jose from "jose";
import { redirect } from "next/navigation";
import { getJwtSecret } from "@/lib/jwt";

export default async function DashboardRootRedirect() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) {
    redirect("/login");
  }

  let targetRoute = "/login";

  try {
    const { payload } = await jose.jwtVerify(token, getJwtSecret());
    const roleName = String(payload.role || "");
    const baseRole =
      roleName === "Super_Admin" || roleName === "Super Admin"
        ? "Super Admin"
        : roleName.split("_")[0];

    if (baseRole.includes("Super") || baseRole.includes("Admin")) {
      targetRoute = "/dashboard/super-admin";
    } else if (baseRole === "HR") {
      targetRoute = "/dashboard/hr";
    } else if (baseRole === "Project Manager") {
      targetRoute = "/dashboard/project-manager";
    } else {
      targetRoute = "/dashboard/employee";
    }
  } catch (error) {
    console.error("Token verification failed:", error);
  }

  redirect(targetRoute);
}