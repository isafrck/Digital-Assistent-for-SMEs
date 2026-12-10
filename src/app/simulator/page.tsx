import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { Simulator } from "./Simulator";

export const dynamic = "force-dynamic";

export default function SimulatorPage() {
  if (env().whatsappMode !== "fake") notFound();
  return <Simulator />;
}
