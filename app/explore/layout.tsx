import type { ReactNode } from "react";

export default function ExploreLayout({ children, viewer }: { children: ReactNode; viewer: ReactNode }) {
  return (
    <>
      {children}
      {viewer}
    </>
  );
}
