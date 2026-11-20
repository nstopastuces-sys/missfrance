import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { httpError } from "@/lib/http";
import { gameOrigin } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const image = await QRCode.toBuffer(gameOrigin(request), { width: 320, margin: 2, errorCorrectionLevel: "M" });
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
  } catch (error) {
    return httpError(error);
  }
}
