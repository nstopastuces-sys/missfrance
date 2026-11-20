import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminClient } from "@/components/admin-client";
import { isDemo } from "@/lib/settings";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  await connection();
  return <AdminClient demo={isDemo()} />;
}
