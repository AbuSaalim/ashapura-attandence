// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { getJwtSecret } from "@/lib/jwt";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Role from "@/models/Role";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    await connectToDatabase();

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      return NextResponse.json(
        { message: "Invalid credentials or disabled account" },
        { status: 401 },
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 },
      );
    }

    // Role Fetching
    const role = await Role.findById(user.role);
    const roleName = role ? role.name : "Unknown";
    const baseRole =
      roleName === "Super_Admin" || roleName === "Super Admin"
        ? "Super Admin"
        : roleName.split("_")[0];

    let redirectUrl = "/dashboard/employee";
    if (baseRole.includes("Super") || baseRole.includes("Admin")) {
      redirectUrl = "/dashboard/super-admin";
    } else if (baseRole === "HR") {
      redirectUrl = "/dashboard/hr";
    } else if (baseRole === "Project Manager") {
      redirectUrl = "/dashboard/project-manager";
    }

    const assignedSites = Array.isArray(user.assignedSites)
      ? user.assignedSites.map((id: any) => id.toString())
      : [];

    // JWT Creation
    const secret = getJwtSecret();

    const token = await new SignJWT({
      userId: user._id.toString(),
      email: user.email,
      role: roleName,
      assignedSites,
      // 🚀 THE FIX: Convert heavy Mongoose array to plain JavaScript array
      permissions: role && role.permissions ? Array.from(role.permissions) : [],
    })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("30d")
      .sign(secret);

    const response = NextResponse.json(
      { message: "Login successful", redirectUrl },
      { status: 200 },
    );

    response.cookies.set({
      name: "auth_token",
      value: token,
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days session
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}