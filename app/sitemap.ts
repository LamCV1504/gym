import type { MetadataRoute } from "next";
import { landingPath, siteUrl } from "@/modules/landing/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return siteUrl ? [{ url: new URL(landingPath, siteUrl).href }] : [];
}
