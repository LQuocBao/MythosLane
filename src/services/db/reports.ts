import { prisma } from "@/lib/prisma";
import type { AdminReport } from "@/types/admin";

export async function getReportsFromDb(): Promise<AdminReport[]> {
  const list = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
  });

  return list.map((r) => ({
    id: r.id,
    storySlug: r.storySlug,
    storyTitle: r.storyTitle,
    reporterName: r.reporterName,
    reason: r.reason,
    createdAt: r.createdAt.toLocaleDateString("en-AU", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    status: r.status as AdminReport["status"],
    priority: r.priority as AdminReport["priority"],
  }));
}

export async function createReportInDb(data: {
  storySlug: string;
  storyTitle: string;
  reporterName?: string;
  reason: string;
}): Promise<AdminReport> {
  const created = await prisma.report.create({
    data: {
      storySlug: data.storySlug,
      storyTitle: data.storyTitle,
      reporterName: data.reporterName || "Anonymous Reader",
      reason: data.reason,
      status: "Open",
      priority: "Medium",
    },
  });

  return {
    id: created.id,
    storySlug: created.storySlug,
    storyTitle: created.storyTitle,
    reporterName: created.reporterName,
    reason: created.reason,
    createdAt: created.createdAt.toLocaleDateString("en-AU", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    status: created.status as AdminReport["status"],
    priority: created.priority as AdminReport["priority"],
  };
}

export async function updateReportStatusInDb(
  id: string,
  status: AdminReport["status"]
): Promise<void> {
  await prisma.report.update({
    where: { id },
    data: { status },
  });
}

export async function deleteReportFromDb(id: string): Promise<void> {
  await prisma.report.delete({
    where: { id },
  });
}
