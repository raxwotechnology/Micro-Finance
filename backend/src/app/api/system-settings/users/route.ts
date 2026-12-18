import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse, hashPassword } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    await connectDB();
    const roleFilter = req.nextUrl.searchParams.get("role");
    const query: { role?: "admin" | "employee" | "customer" } =
      roleFilter === "admin" || roleFilter === "employee" || roleFilter === "customer"
        ? { role: roleFilter }
        : {};

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET /api/system-settings/users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user accounts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const body = await req.json();
    const { name, email, phone, password, role = "employee" } = body;

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { error: "Name, email, phone, and password are required" },
        { status: 400 }
      );
    }

    if (!["admin", "employee", "customer"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    await connectDB();
    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(String(password));
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      phone: String(phone).trim(),
      password: hashedPassword,
      role,
      isActive: true,
    });

    await AuditLog.create({
      action: "CREATE_USER_ACCOUNT",
      entityType: "User",
      entityId: user._id.toString(),
      performedBy: admin.name || "Admin",
      newValue: `${user.email} (${user.role})`,
    });

    const safeUser = user.toObject();
    delete (safeUser as unknown as Record<string, unknown>).password;

    return NextResponse.json({ user: safeUser }, { status: 201 });
  } catch (error) {
    console.error("POST /api/system-settings/users error:", error);
    return NextResponse.json(
      { error: "Failed to create user account" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const body = await req.json();
    const { userId, name, email, phone, isActive, role, newPassword } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }

    if (typeof phone === "string" && phone.trim()) {
      user.phone = phone.trim();
    }

    if (typeof email === "string" && email.trim()) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail !== user.email) {
        const existing = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });
        if (existing) {
          return NextResponse.json(
            { error: "A user with this email already exists" },
            { status: 409 }
          );
        }
        user.email = normalizedEmail;
      }
    }

    if (typeof isActive === "boolean") {
      if (user._id.toString() === admin.userId && !isActive) {
        return NextResponse.json(
          { error: "You cannot deactivate your own admin account" },
          { status: 400 }
        );
      }
      user.isActive = isActive;
    }

    if (role && ["admin", "employee", "customer"].includes(role)) {
      user.role = role;
    }

    if (typeof newPassword === "string" && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }
      user.password = await hashPassword(newPassword.trim());
    }

    await user.save();

    await AuditLog.create({
      action: "UPDATE_USER_ACCOUNT",
      entityType: "User",
      entityId: user._id.toString(),
      performedBy: admin.name || "Admin",
      newValue: `${user.email} (active: ${user.isActive}, role: ${user.role})`,
    });

    const safeUser = user.toObject();
    delete (safeUser as unknown as Record<string, unknown>).password;

    return NextResponse.json({ user: safeUser });
  } catch (error) {
    console.error("PATCH /api/system-settings/users error:", error);
    return NextResponse.json(
      { error: "Failed to update user account" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    if (userId === admin.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own account" },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await User.findByIdAndDelete(userId);
    if (!deleted) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "DELETE_USER_ACCOUNT",
      entityType: "User",
      entityId: userId,
      performedBy: admin.name || "Admin",
      previousValue: `${deleted.email} (${deleted.role})`,
    });

    return NextResponse.json({ message: "User deleted" });
  } catch (error) {
    console.error("DELETE /api/system-settings/users error:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
