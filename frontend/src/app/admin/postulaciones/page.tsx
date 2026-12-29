import type { Metadata } from "next";
import { PostulacionesAdmin } from "@/components/postulaciones-admin";

export const metadata: Metadata = {
  title: "Postulaciones | CaniGo",
  robots: { index: false },
};

export default function Page() {
  return <PostulacionesAdmin />;
}
