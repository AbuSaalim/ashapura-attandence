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
    const roleName = payload.role as string;

    if (roleName.includes("Super") || roleName.includes("Admin")) {
      targetRoute = "/dashboard/super-admin";
    } else if (roleName.includes("HR")) {
      targetRoute = "/dashboard/hr";
    } else {
      targetRoute = "/dashboard/employee";
    }
  } catch (error) {
    console.error("Token verification failed:", error);
  }

  redirect(targetRoute);
}