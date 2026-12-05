import { NextRequest, NextResponse } from "next/server";
import {
  getUsersFromDb,
  updateUserStatusInDb,
  updateUserRoleInDb,
  createUserInDb,
} from "@/services/db/settings";

export async function GET() {
  try {
    const users = await getUsersFromDb();
    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const requesterRole =
      request.headers.get("x-user-role") || body.requesterRole;

    // RBAC: Only Admin can create new staff accounts
    if (requesterRole !== "Admin") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Access Denied: Only Administrators (Admin) have permission to create new staff accounts.",
        },
        { status: 403 }
      );
    }

    if (!body.name || !body.email) {
      return NextResponse.json(
        { success: false, error: "Full name and email are required." },
        { status: 400 }
      );
    }

    if (body.role && body.role !== "Editor") {
      return NextResponse.json(
        {
          success: false,
          error: "Access Denied: New staff accounts can only be created with the Editor role.",
        },
        { status: 403 }
      );
    }

    const newUser = await createUserInDb({
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      password: body.password || "password123",
      role: "Editor",
    });

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const requesterRole =
      request.headers.get("x-user-role") || body.requesterRole;

    // RBAC: Only Admin can update account statuses (suspend/reactivate) or change roles
    if (requesterRole !== "Admin") {
      return NextResponse.json(
        {
          success: false,
          error: "Access Denied: Only Administrators (Admin) have permission to modify staff accounts.",
        },
        { status: 403 }
      );
    }

    if (!body.id) {
      return NextResponse.json(
        { success: false, error: "Account ID is required." },
        { status: 400 }
      );
    }

    if (body.status) {
      await updateUserStatusInDb(body.id, body.status);
    }

    if (body.role) {
      if (body.role !== "Editor") {
        return NextResponse.json(
          {
            success: false,
            error: "Access Denied: Staff role cannot be elevated to Admin.",
          },
          { status: 403 }
        );
      }
      await updateUserRoleInDb(body.id, "Editor");
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

