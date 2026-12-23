import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import * as jose from "jose";
import { getJwtSecret } from "@/lib/jwt";

export async function GET(request: Request) {
  try {
    const token = request.headers.get("cookie")?.split("auth_token=")[1]?.split(";")[0];
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const { payload } = await jose.jwtVerify(token, getJwtSecret());
    const userId = payload.userId;

    await connectToDatabase();

    // Aaj ki date nikalo YYYY-MM-DD format mein (Strict IST Timezone)
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

    // Fetch Leave & Attendance in parallel with lean()
    const [leaveRecord, attendanceRecord] = await Promise.all([
      Leave.findOne({ userId, date: today, status: "Approved" }).lean(),
      Attendance.findOne({ userId, date: today }).lean(),
    ]);

    if (leaveRecord) {
      return NextResponse.json({
        hasPunchedIn: false,
        hasPunchedOut: false,
        isOnLeave: true,
        leaveStatus: (leaveRecord as any).status,
      });
    }

    if (!attendanceRecord) {
      return NextResponse.json({ hasPunchedIn: false, hasPunchedOut: false, isOnLeave: false });
    }

    return NextResponse.json({
      hasPunchedIn: !!(attendanceRecord as any).punchIn?.time,
      hasPunchedOut: !!(attendanceRecord as any).punchOut?.time,
      isOnLeave: false,
      record: attendanceRecord,
    });

  } catch (error) {
    console.error("TODAY ATTENDANCE ERROR:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}