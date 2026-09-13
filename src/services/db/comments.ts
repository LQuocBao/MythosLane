import { prisma } from "@/lib/prisma";
import type { AdminComment } from "@/types/admin";

export async function getCommentsFromDb(storySlug?: string): Promise<AdminComment[]> {
  const where: any = {};
  if (storySlug) where.storySlug = storySlug;

  const list = await prisma.comment.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return list.map((c) => ({
    id: c.id,
    storySlug: c.storySlug,
    storyTitle: c.storyTitle,
    author: c.author,
    date: c.date,
    text: c.text,
    status: c.status as AdminComment["status"],
  }));
}

export async function createCommentInDb(data: {
  storySlug: string;
  storyTitle: string;
  author: string;
  text: string;
}): Promise<AdminComment> {
  const created = await prisma.comment.create({
    data: {
      storySlug: data.storySlug,
      storyTitle: data.storyTitle,
      author: data.author || "Reader",
      date: "Just now",
      text: data.text,
      status: "Approved",
    },
  });

  return {
    id: created.id,
    storySlug: created.storySlug,
    storyTitle: created.storyTitle,
    author: created.author,
    date: created.date,
    text: created.text,
    status: created.status as AdminComment["status"],
  };
}

export async function updateCommentStatusInDb(
  id: string,
  status: AdminComment["status"]
): Promise<void> {
  await prisma.comment.update({
    where: { id },
    data: { status },
  });
}

export async function deleteCommentFromDb(id: string): Promise<void> {
  await prisma.comment.delete({
    where: { id },
  });
}
