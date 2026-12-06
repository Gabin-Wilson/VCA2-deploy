import "server-only";

import type { SheetFooterInfo } from "@/components/lessons/printable-sheet";
import { getPublicConfig } from "@/lib/config/public";
import { qrCodeDataUri } from "@/lib/courses/qr";
import { trimTrailingChars } from "@/lib/text";

/** Link and QR code to a course's games, printed at the bottom of its sheets. */
export async function sheetFooter(shareCode: string): Promise<SheetFooterInfo> {
  const playUrl = `${trimTrailingChars(getPublicConfig().NEXT_PUBLIC_APP_URL, "/")}/c/${shareCode}`;
  return { playUrl, qrCode: await qrCodeDataUri(playUrl) };
}
