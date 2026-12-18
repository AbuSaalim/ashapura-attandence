// src/app/api/auth/register-verify/route.ts
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import * as jose from "jose";
import { cookies } from "next/headers";
import { getJwtSecret } from "@/lib/jwt";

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

    const body = await request.json().catch(() => ({}));
    const { response } = body;

    if (!response) {
      return NextResponse.json(
        { message: "Missing authenticator response." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const user = await User.findById(userId);
    if (!user || !user.isActive || !user.currentChallenge) {
      return NextResponse.json(
        { message: "User not found, disabled, or registration challenge expired/missing." },
        { status: 404 }
      );
    }

    const origin = new URL(request.url).origin;
    const expectedOrigin = process.env.NEXT_PUBLIC_APP_URL
      ? [process.env.NEXT_PUBLIC_APP_URL, origin]
      : [origin, "http://localhost:3000", "http://127.0.0.1:3000"];

    const hostname = new URL(request.url).hostname;
    const expectedRPID = process.env.NEXT_PUBLIC_RP_ID
      ? [process.env.NEXT_PUBLIC_RP_ID, hostname]
      : [hostname, "localhost", "127.0.0.1"];

    const verification = await verifyRegistrationResponse({
      response: response as any,
      expectedChallenge: user.currentChallenge,
      expectedOrigin,
      expectedRPID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { message: "Biometric registration verification failed." },
        { status: 400 }
      );
    }

    const { credential, credentialDeviceType, credentialBackedUp } =
      verification.registrationInfo;

    user.passkeys = user.passkeys || [];
    user.passkeys.push({
      credentialID: credential.id, // Stored as Base64URLString
      credentialPublicKey: Buffer.from(credential.publicKey), // Stored as Buffer
      counter: credential.counter,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: credential.transports,
    });

    // Clear challenge after successful registration
    user.currentChallenge = undefined;
    await user.save();

    return NextResponse.json(
      {
        message: "Biometric/Fingerprint registered successfully!",
        verified: true,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("REGISTER-VERIFY ERROR:", error);
    return NextResponse.json(
      { message: "Internal Server Error", error: error?.message },
      { status: 500 }
    );
  }
}
