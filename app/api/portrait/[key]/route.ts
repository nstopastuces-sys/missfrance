import type { NextRequest } from "next/server";
import { httpError } from "@/lib/http";
import { readPortrait } from "@/lib/portraits";

export async function GET(_request: NextRequest, { params }: RouteContext<"/api/portrait/[key]">) {
  try {
    return await readPortrait((await params).key);
  } catch (error) {
    return httpError(error);
  }
}
