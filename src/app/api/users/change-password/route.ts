import { NextRequest, NextResponse } from "next/server";
import { changeUserPasswordInDb } from "@/services/db/settings";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, currentPassword, newPassword } = body;

    if (!email || !currentPassword || !newPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter your email, current password, and new password.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "New password must be at least 6 characters long.",
        },
        { status: 400 }
      );
    }

    await changeUserPasswordInDb(email.trim().toLowerCase(), currentPassword, newPassword);

    return NextResponse.json({
      success: true,
      message: "Password updated successfully!",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update password." },
      { status: 400 }
    );
  }
}
