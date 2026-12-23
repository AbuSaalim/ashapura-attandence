import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import * as jose from "jose";
import { getJwtSecret } from "@/lib/jwt";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

type AuthResult =
  | { authorized: true; userId: string; email: string; role: string }
  | { authorized: false; response: NextResponse };

function extractBaseRole(role: string): string {
  if (!role) return "";
  if (role === "Super_Admin" || role === "Super Admin") return "Super Admin";
  return role.split("_")[0];
}

/**
 * Verifies that the incoming request has a valid JWT session cookie
 * matching at least one of the allowed base roles.
 */
export async function verifyRoleAccess(
  allowedKeywords: string[] = ["Super", "Admin", "HR"]
): Promise<AuthResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  try {
    const { payload } = await jose.jwtVerify(token, getJwtSecret());
    const baseRole = extractBaseRole(String(payload.role || ""));

    const isAllowed = allowedKeywords.some((kw) => baseRole.includes(kw));

    if (!isAllowed) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: "Forbidden: Insufficient permissions." },
          { status: 403 }
        ),
      };
    }

    return {
      authorized: true,
      userId: String(payload.userId || ""),
      email: payload.email ? String(payload.email) : "Admin",
      role: baseRole,
    };
  } catch {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
}

/**
 * Verifies that the incoming request has a valid Admin, Super Admin, or HR session cookie.
 */
export async function verifyPayrollAccess(): Promise<AuthResult> {
  return verifyRoleAccess(["Super", "Admin", "HR"]);
}

/**
 * Verifies that the incoming request is from Super Admin, Project Manager, or HR (read-only for HR; Employee is blocked).
 */
export async function verifyVendorReadAccess(): Promise<AuthResult> {
  return verifyRoleAccess(["Super", "Admin", "Project Manager", "HR"]);
}

/**
 * Verifies that the incoming request is from Super Admin or Project Manager (HR and Employee are blocked).
 */
export async function verifyVendorWriteAccess(): Promise<AuthResult> {
  return verifyRoleAccess(["Super", "Admin", "Project Manager"]);
}

/**
 * Backward-compatible alias for vendor write access.
 */
export async function verifyVendorAccess(): Promise<AuthResult> {
  return verifyVendorWriteAccess();
}

/**
 * Verifies that the incoming request is from Super Admin, Project Manager, or HR (Employee is blocked).
 */
export async function verifyInventoryAccess(): Promise<AuthResult> {
  return verifyRoleAccess(["Super", "Admin", "Project Manager", "HR"]);
}

/**
 * Returns null for unrestricted roles (Super Admin / HR), or string[] of assigned site IDs for Project Manager.
 */
export async function getAssignedSiteIdsForUser(
  userId: string,
  role: string
): Promise<string[] | null> {
  if (role !== "Project Manager") return null;
  await connectToDatabase();
  const user = await User.findById(userId).select("assignedSites").lean();
  if (!user || !Array.isArray((user as any).assignedSites)) return [];
  return (user as any).assignedSites.map((id: any) => id.toString());
}
