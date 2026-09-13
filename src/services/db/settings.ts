import { prisma } from "@/lib/prisma";
import type { SiteSettings, AdminCategory, AdminUser } from "@/types/admin";

export async function getSettingsFromDb(): Promise<SiteSettings> {
  const row = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });

  if (!row) {
    return {
      siteName: "Mythos Lane",
      tagline: "Stories & Drama",
      description:
        "Captivating serialized drama, country secrets, romance and emotional Australian fiction.",
      siteUrl: "https://mythoslane.com",
      contactEmail: "editor@mythoslane.com",
      defaultReadingFont: "Serif",
      defaultFontSize: "SM",
      enableComments: true,
      enableReports: true,
    };
  }

  return {
    siteName: row.siteName,
    tagline: row.tagline,
    description: row.description,
    siteUrl: row.siteUrl,
    contactEmail: row.contactEmail,
    defaultReadingFont: row.defaultReadingFont as "Serif" | "Sans",
    defaultFontSize: row.defaultFontSize as "SM" | "MD" | "LG",
    enableComments: row.enableComments,
    enableReports: row.enableReports,
  };
}

export async function saveSettingsInDb(data: SiteSettings): Promise<SiteSettings> {
  const saved = await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {
      siteName: data.siteName,
      tagline: data.tagline,
      description: data.description,
      siteUrl: data.siteUrl,
      contactEmail: data.contactEmail,
      defaultReadingFont: data.defaultReadingFont,
      defaultFontSize: data.defaultFontSize,
      enableComments: data.enableComments,
      enableReports: data.enableReports,
    },
    create: {
      id: "default",
      siteName: data.siteName,
      tagline: data.tagline,
      description: data.description,
      siteUrl: data.siteUrl,
      contactEmail: data.contactEmail,
      defaultReadingFont: data.defaultReadingFont,
      defaultFontSize: data.defaultFontSize,
      enableComments: data.enableComments,
      enableReports: data.enableReports,
    },
  });

  return {
    siteName: saved.siteName,
    tagline: saved.tagline,
    description: saved.description,
    siteUrl: saved.siteUrl,
    contactEmail: saved.contactEmail,
    defaultReadingFont: saved.defaultReadingFont as "Serif" | "Sans",
    defaultFontSize: saved.defaultFontSize as "SM" | "MD" | "LG",
    enableComments: saved.enableComments,
    enableReports: saved.enableReports,
  };
}

export async function getCategoriesFromDb(): Promise<AdminCategory[]> {
  const list = await prisma.category.findMany();
  // Count stories for each category
  const storiesCount = await prisma.story.groupBy({
    by: ["categorySlug"],
    _count: { id: true },
  });

  const countMap: Record<string, number> = {};
  storiesCount.forEach((sc) => {
    countMap[sc.categorySlug] = sc._count.id;
  });

  const totalStories = await prisma.story.count();

  return list.map((c) => ({
    name: c.name,
    slug: c.slug,
    description: c.description || `Curated collection of ${c.name} fiction`,
    count: c.slug === "all" ? totalStories : countMap[c.slug] || 0,
  }));
}

export async function createCategoryInDb(cat: { name: string; slug: string; description?: string }): Promise<void> {
  await prisma.category.create({
    data: {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
    },
  });
}

export async function deleteCategoryFromDb(slug: string): Promise<void> {
  await prisma.category.delete({
    where: { slug },
  });
}

export async function getUsersFromDb(): Promise<AdminUser[]> {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as AdminUser["role"],
    status: u.status as AdminUser["status"],
    joinedAt: u.joinedAt,
    lastActive: u.lastActive,
  }));
}

export async function updateUserStatusInDb(id: string, status: AdminUser["status"]): Promise<void> {
  await prisma.user.update({
    where: { id },
    data: { status },
  });
}

export async function updateUserRoleInDb(id: string, role: AdminUser["role"]): Promise<void> {
  await prisma.user.update({
    where: { id },
    data: { role },
  });
}

export async function createUserInDb(data: {
  name: string;
  email: string;
  password?: string;
  role?: "Admin" | "Editor";
}): Promise<AdminUser> {
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existing) {
    throw new Error(`An account with email ${data.email} already exists.`);
  }

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: data.password || "password123",
      role: data.role || "Editor",
      status: "Active",
      joinedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      lastActive: "Just now",
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as AdminUser["role"],
    status: user.status as AdminUser["status"],
    joinedAt: user.joinedAt,
    lastActive: user.lastActive,
  };
}

export async function changeUserPasswordInDb(
  email: string,
  oldPassword: string,
  newPassword: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("User account not found.");
  }

  if (user.password !== oldPassword) {
    throw new Error("Current password is incorrect.");
  }

  if (!newPassword || newPassword.length < 6) {
    throw new Error("New password must be at least 6 characters.");
  }

  await prisma.user.update({
    where: { email },
    data: { password: newPassword },
  });
}

export async function authenticateUserInDb(
  email: string,
  password: string
): Promise<AdminUser> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  if (user.password !== password) {
    throw new Error("Invalid email or password.");
  }

  if (user.status === "Suspended") {
    throw new Error("This account is currently suspended. Please contact Super Administrator.");
  }

  await prisma.user.update({
    where: { email },
    data: { lastActive: "Just now" },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as AdminUser["role"],
    status: user.status as AdminUser["status"],
    joinedAt: user.joinedAt,
    lastActive: "Just now",
  };
}


