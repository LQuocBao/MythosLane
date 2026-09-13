import { NextRequest, NextResponse } from "next/server";
import { authenticateUserInDb } from "@/services/db/settings";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter your email and password." },
        { status: 400 }
      );
    }

    const user = await authenticateUserInDb(email.trim().toLowerCase(), password);

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Authentication failed." },
      { status: 401 }
    );
  }
}
