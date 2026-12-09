import type { ReactNode } from "react";
import { DevNavigator } from "./_components/dev-navigator";
import { DEV_TOOLS } from "@/lib/dev-flag";

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <>
    {children}
    {DEV_TOOLS && <DevNavigator />}
  </>;
}
