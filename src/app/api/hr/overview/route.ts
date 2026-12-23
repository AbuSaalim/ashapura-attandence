import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Role from "@/models/Role";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import { verifyRoleAccess } from "@/lib/payrollAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await verifyRoleAccess(["Super", "Admin", "HR"]);
    if (!auth.authorized) return auth.response;

    await connectToDatabase();
    const todayIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const superAdminRoles = await Role.find({ name: { $regex: /^Super/i } })
      .select("_id")
      .lean();
    const superIds = superAdminRoles.map((r: any) => r._id);

    const [totalStaff, activeToday, pendingLeaves] = await Promise.all([
      User.countDocuments({
        isActive: true,
        ...(superIds.length > 0 ? { role: { $nin: superIds } } : {}),
      }),
      Attendance.countDocuments({
        date: todayIST,
        status: { $in: ["In Progress", "Present"] },
      }),
      Leave.countDocuments({ status: "Pending" }),
    ]);

    return NextResponse.json(
      { totalStaff, activeToday, pendingLeaves },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("GET /api/hr/overview error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch HR overview" },
      { status: 500 }
    );
  }
}
