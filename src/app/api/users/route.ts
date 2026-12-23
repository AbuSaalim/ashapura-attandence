// src/app/api/users/route.ts
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Role from "@/models/Role";
import Site from "@/models/Site";
import { verifyRoleAccess } from "@/lib/payrollAuth";

// NEXT.JS CACHE KILLER: Yeh line Next.js ko force karti hai ki hamesha fresh data laaye
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await verifyRoleAccess(["Super", "Admin"]);
    if (!auth.authorized) return auth.response;

    await connectToDatabase();
    void Site;

    // Fetch all users from the database
    const users = await User.find({})
      .populate("assignedSites", "name")
      .sort({ createdAt: -1 });

    // Fetch all roles to map them manually
    const roles = await Role.find({});
    const roleMap = new Map(roles.map((r) => [r._id.toString(), r]));

    const formattedUsers = users.map((user: any) => {
      const userRole = user.role ? roleMap.get(user.role.toString()) : null;
      const displayRole = userRole ? userRole.name.split("_")[0] : "Super Admin";
      const assignedSiteDocs = Array.isArray(user.assignedSites) ? user.assignedSites : [];

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: displayRole,
        isActive: user.isActive,
        createdAt: user.createdAt,
        permissions: userRole ? userRole.permissions : [],
        assignedSites: assignedSiteDocs.map((s: any) => s._id?.toString() || s.toString()),
        assignedSiteNames: assignedSiteDocs
          .filter((s: any) => s && typeof s === "object" && s.name)
          .map((s: any) => s.name),
      };
    });

    return NextResponse.json({ users: formattedUsers }, { status: 200 });
  } catch (error) {
    console.error("FETCH USERS API FATAL ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error while fetching users" },
      { status: 500 }
    );
  }
}