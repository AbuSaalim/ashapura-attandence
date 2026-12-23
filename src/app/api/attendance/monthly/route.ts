import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import PublicHoliday from "@/models/PublicHoliday";
import * as jose from "jose";
import { getJwtSecret } from "@/lib/jwt";

export async function GET(request: Request) {
  try {
    const token = request.headers.get("cookie")?.split("auth_token=")[1]?.split(";")[0];
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const { payload } = await jose.jwtVerify(token, getJwtSecret());
    const userId = payload.userId;

    // URL se month aur year nikalenge (e.g., ?month=6&year=2026)
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month"); 
    const year = searchParams.get("year");

    if (!month || !year) return NextResponse.json({ message: "Month and year required" }, { status: 400 });

    await connectToDatabase();

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    await Attendance.updateMany(
      { userId, date: { $lt: today }, status: "In Progress" },
      { $set: { status: "Missed Out" } }
    );

    // Create regex to match dates like "2026-06-XX"
    const datePattern = new RegExp(`^${year}-${month.padStart(2, "0")}`);

    const [attendances, leaves, holidays] = await Promise.all([
      Attendance.find({ userId, date: { $regex: datePattern } }).lean(),
      Leave.find({ userId, date: { $regex: datePattern } }).lean(),
      PublicHoliday.find({ isActive: true, dateString: { $regex: datePattern } }).lean(),
    ]);

    return NextResponse.json({ attendances, leaves, holidays });

  } catch (error) {
    console.error("MONTHLY FETCH ERROR:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}