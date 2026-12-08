import type { ReactNode } from "react";
import { DevNavigator } from "./_components/dev-navigator";

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <>
    {children}
    {process.env.NODE_ENV === "development" && <DevNavigator />}
  </>;
}
