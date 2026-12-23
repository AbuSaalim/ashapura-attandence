// src/app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import * as jose from "jose";
import { getJwtSecret } from "@/lib/jwt";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Site from "@/models/Site";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { payload } = await jose.jwtVerify(token, getJwtSecret());
    
    await connectToDatabase();
    void Site;
    const user = await User.findById(payload.userId)
      .select("name email assignedSites")
      .populate("assignedSites", "name location status")
      .lean();

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Role ko clean karna (e.g., "Store_abc@xyz.com" -> "Store")
    let baseRole = payload.role as string;
    if (baseRole === "Super_Admin" || baseRole === "Super Admin" || baseRole.startsWith("Super")) {
      baseRole = "Super Admin";
    } else {
      baseRole = baseRole.split("_")[0];
    }

    const assignedSites = Array.isArray((user as any).assignedSites)
      ? (user as any).assignedSites.map((s: any) => s._id?.toString() || s.toString())
      : [];

    const assignedSiteDetails = Array.isArray((user as any).assignedSites)
      ? (user as any).assignedSites
          .filter((s: any) => s && typeof s === "object" && s.name)
          .map((s: any) => ({ _id: s._id.toString(), name: s.name }))
      : [];

    return NextResponse.json({
      id: (user as any)._id.toString(),
      name: (user as any).name,
      email: (user as any).email,
      role: baseRole,
      assignedSites,
      assignedSiteDetails,
    }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: "Invalid token" }, { status: 401 });
  }
}