import type { Metadata } from "next";
import { WalkersPanel } from "@/components/walkers-panel";

export const metadata: Metadata = {
  title: "Paseadores",
  description: "Panel interno para administrar el equipo de paseadores.",
  robots: { index: false, follow: false },
};

export default function PaseadoresPage() {
  return <WalkersPanel />;
}
