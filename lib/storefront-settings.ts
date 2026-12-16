import "server-only";

import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_STOP_DESK_COMMUNE_KEYS,
  isCommuneForWilaya,
  type ProductDto,
} from "@/lib/store-data";

export type StorefrontSettingsDto = {
  bestSellerProductIds: string[];
  bestSellerTitle: string;
  bestSellerSubtitle: string;
  bestSellerImage: string;
  stopDeskCommuneKeys: string[];
};

const DEFAULT_SETTINGS: StorefrontSettingsDto = {
  bestSellerProductIds: [],
  bestSellerTitle: "أفضل المبيعات",
  bestSellerSubtitle: "اختياراتنا المميزة لكم",
  bestSellerImage: "",
  stopDeskCommuneKeys: [...DEFAULT_STOP_DESK_COMMUNE_KEYS],
};

function toSettingsDto(settings: {
  bestSellerProductIds: string;
  bestSellerTitle: string;
  bestSellerSubtitle: string;
  bestSellerImage: string;
  stopDeskCommuneKeys: string | null;
} | null): StorefrontSettingsDto {
  if (!settings) return DEFAULT_SETTINGS;

  const parsedIds: unknown = JSON.parse(settings.bestSellerProductIds);
  if (!Array.isArray(parsedIds) || !parsedIds.every((id) => typeof id === "string")) {
    throw new Error("Storefront best seller settings contain invalid product IDs.");
  }
  const parsedStopDeskKeys: unknown = settings.stopDeskCommuneKeys === null
    ? DEFAULT_STOP_DESK_COMMUNE_KEYS
    : JSON.parse(settings.stopDeskCommuneKeys);
  if (
    !Array.isArray(parsedStopDeskKeys)
    || !parsedStopDeskKeys.every(isValidStopDeskCommuneKey)
  ) {
    throw new Error("Storefront stop desk settings contain invalid commune keys.");
  }

  return {
    bestSellerProductIds: [...new Set(parsedIds)],
    bestSellerTitle: settings.bestSellerTitle,
    bestSellerSubtitle: settings.bestSellerSubtitle,
    bestSellerImage: settings.bestSellerImage,
    stopDeskCommuneKeys: [...new Set(parsedStopDeskKeys)],
  };
}

function isValidStopDeskCommuneKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const separator = value.indexOf("|");
  if (separator <= 0 || value.indexOf("|", separator + 1) !== -1) return false;
  return isCommuneForWilaya(value.slice(0, separator), value.slice(separator + 1));
}

export async function getStorefrontSettings(): Promise<StorefrontSettingsDto> {
  const settings = await prisma.storefrontSettings.findUnique({
    where: { id: 1 },
    select: {
      bestSellerProductIds: true,
      bestSellerTitle: true,
      bestSellerSubtitle: true,
      bestSellerImage: true,
      stopDeskCommuneKeys: true,
    },
  });
  return toSettingsDto(settings);
}

export function getBestSellerProducts(products: ProductDto[], settings: StorefrontSettingsDto) {
  const byId = new Map(products.map((product) => [product.id, product]));
  return settings.bestSellerProductIds
    .map((id) => byId.get(id))
    .filter((product): product is ProductDto => product !== undefined && product.isActive);
}

export async function updateStorefrontSettings(input: StorefrontSettingsDto) {
  if (!(await hasAdminSession())) {
    throw new Error("غير مصرح بتعديل إعدادات واجهة المتجر.");
  }

  if (
    !input
    || !Array.isArray(input.bestSellerProductIds)
    || input.bestSellerProductIds.length > 8
    || !input.bestSellerProductIds.every((id) => typeof id === "string" && id.length > 0 && id.length <= 100)
    || !Array.isArray(input.stopDeskCommuneKeys)
    || !input.stopDeskCommuneKeys.every(isValidStopDeskCommuneKey)
  ) {
    throw new Error("اختاروا 8 منتجات مميزة كحد أقصى.");
  }
  const title = input.bestSellerTitle.trim();
  const subtitle = input.bestSellerSubtitle.trim();
  const image = input.bestSellerImage.trim();
  if (!title || title.length > 100 || subtitle.length > 240) {
    throw new Error("أدخلوا عنواناً صالحاً ووصفاً لا يتجاوز 240 حرفاً.");
  }
  if (image.length > 2048) {
    throw new Error("رابط صورة البانر طويل جداً.");
  }
  if (
    image
    && !/^\/uploads\/[a-zA-Z0-9-]+\.(jpg|png|webp|avif)$/.test(image)
  ) {
    let url: URL;
    try {
      url = new URL(image);
    } catch {
      throw new Error("رابط صورة البانر غير صالح.");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("يجب أن يستخدم رابط صورة البانر بروتوكول HTTP أو HTTPS.");
    }
  }

  const productIds = [...new Set(input.bestSellerProductIds)];
  const foundProducts = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    select: { id: true },
  });
  if (foundProducts.length !== productIds.length) {
    throw new Error("تأكدوا من أن جميع المنتجات المختارة مفعّلة في الكتالوج.");
  }

  await prisma.storefrontSettings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      bestSellerProductIds: JSON.stringify(productIds),
      bestSellerTitle: title,
      bestSellerSubtitle: subtitle,
      bestSellerImage: image,
      stopDeskCommuneKeys: JSON.stringify([...new Set(input.stopDeskCommuneKeys)]),
    },
    update: {
      bestSellerProductIds: JSON.stringify(productIds),
      bestSellerTitle: title,
      bestSellerSubtitle: subtitle,
      bestSellerImage: image,
      stopDeskCommuneKeys: JSON.stringify([...new Set(input.stopDeskCommuneKeys)]),
    },
  });
}

export async function updateStopDeskCommunes(input: unknown) {
  if (!(await hasAdminSession())) {
    throw new Error("غير مصرح بتعديل إعدادات التوصيل إلى المكتب.");
  }
  if (
    !Array.isArray(input)
    || input.length > 2000
    || !input.every(isValidStopDeskCommuneKey)
  ) {
    throw new Error("قائمة بلديات Stop Desk غير صالحة.");
  }

  const stopDeskCommuneKeys = JSON.stringify([...new Set(input)]);
  await prisma.storefrontSettings.upsert({
    where: { id: 1 },
    create: { id: 1, stopDeskCommuneKeys },
    update: { stopDeskCommuneKeys },
  });
}
