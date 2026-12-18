// src/app/api/auth/register-challenge/route.ts
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import * as jose from "jose";
import { cookies } from "next/headers";
import { getJwtSecret } from "@/lib/jwt";

function toBase64Url(val: any): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (val._bsontype === "Binary" && typeof val.value === "function") {
    return Buffer.from(val.value(true)).toString("base64url");
  }
  if (val instanceof Uint8Array || Buffer.isBuffer(val)) {
    return Buffer.from(val).toString("base64url");
  }
  if (val.buffer) {
    return Buffer.from(val.buffer).toString("base64url");
  }
  return Buffer.from(val).toString("base64url");
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized. Please sign in first to register a passkey." },
        { status: 401 }
      );
    }

    let userId: string | null = null;
    try {
      const { payload } = await jose.jwtVerify(token, getJwtSecret());
      userId = payload.userId ? String(payload.userId) : null;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired session token." },
        { status: 401 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { message: "Invalid session token payload." },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const user = await User.findById(userId);
    if (!user || !user.isActive) {
      return NextResponse.json(
        { message: "User not found or account is disabled." },
        { status: 404 }
      );
    }

    // Convert existing passkeys for excludeCredentials to avoid duplicate registrations
    const excludeCredentials = (user.passkeys || []).map((passkey: any) => ({
      id: toBase64Url(passkey.credentialID),
      type: "public-key" as const,
      transports: passkey.transports,
    }));

    const hostname = new URL(request.url).hostname;
    const rpID = process.env.NEXT_PUBLIC_RP_ID || hostname;

    const options = await generateRegistrationOptions({
      rpName: "Ashapura Builders",
      rpID,
      userID: new Uint8Array(Buffer.from(user._id.toString())) as any,
      userName: user.email,
      userDisplayName: user.name || user.email,
      attestationType: "none",
      excludeCredentials: excludeCredentials as any,
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
        authenticatorAttachment: "platform", // Encourages device biometrics (Touch ID, Face ID, Windows Hello)
      },
    });

    // Save the challenge temporarily in user doc for verification step
    user.currentChallenge = options.challenge;
    await user.save();

    return NextResponse.json(options, { status: 200 });
  } catch (error: any) {
    console.error("REGISTER-CHALLENGE ERROR:", error);
    return NextResponse.json(
      { message: "Internal Server Error", error: error?.message },
      { status: 500 }
    );
  }
}
