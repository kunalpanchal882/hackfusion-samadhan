import type { MetadataRoute } from "next";
import { BAR_COLORS } from "@/lib/theme";

/** Lets a phone or computer install Samadhan. Staff who open it are sent on to their own screens. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Samadhan",
    short_name: "Samadhan",
    description: "Grievance helpline for Nanded district",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BAR_COLORS.light,
    theme_color: BAR_COLORS.light,
    categories: ["government", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New complaint", url: "/" },
      { name: "My complaints", url: "/complaints" },
    ],
  };
}
