import type { Metadata } from "next";
import "./globals.css";
import "./platform.css";
import "./platform-roles.css";
import "./brand.css";
import "./homepage-image-heights.css";
import "./responsive-spacing.css";
import "./access.css";

export const metadata: Metadata = {
  title: "A-set — One platform for every learning community",
  description: "Connect learners, teaching teams, academic leaders, and institution operations on one easy-to-use education platform.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

