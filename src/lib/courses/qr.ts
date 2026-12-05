import "server-only";

import QRCode from "qrcode";

/**
 * QR code of a URL as an SVG data URI, ready for an `<img src>`. Generated on
 * the server so no QR code library reaches the browser, and an image rather
 * than inline markup so nothing is injected into the page.
 */
export async function qrCodeDataUri(url: string): Promise<string> {
  const svg = await QRCode.toString(url, { type: "svg", margin: 2 });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
