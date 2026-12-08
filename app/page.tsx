import { redirect } from "next/navigation";
import { landingPath } from "@/modules/landing/config";

export default function Home() {
  redirect(landingPath);
}
