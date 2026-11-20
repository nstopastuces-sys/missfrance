import type { Metadata } from "next";
import { Screen } from "@/components/screen";

export const metadata: Metadata = { title: "Grand écran" };

export default function ScreenPage() {
  return <Screen />;
}
