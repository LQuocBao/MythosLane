import { prisma } from "@/lib/prisma";
import { adminAdSettings } from "@/lib/mockData";
import type { AdSettings } from "@/types/admin";

export async function getAdSettingsFromDb(): Promise<AdSettings> {
  try {
    const row = await prisma.adConfig.findUnique({
      where: { id: "default" },
    });
    if (row?.dataJson) {
      return JSON.parse(row.dataJson) as AdSettings;
    }
  } catch (err) {
    console.warn("getAdSettingsFromDb fallback:", err);
  }
  return adminAdSettings;
}

export async function saveAdSettingsInDb(settings: AdSettings): Promise<AdSettings> {
  await prisma.adConfig.upsert({
    where: { id: "default" },
    update: { dataJson: JSON.stringify(settings) },
    create: {
      id: "default",
      dataJson: JSON.stringify(settings),
    },
  });
  return settings;
}
