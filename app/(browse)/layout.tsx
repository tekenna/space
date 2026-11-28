import { Suspense } from "react";
import { Footer, MobileTabBar, NavFallback, TopNav } from "@/components/viewer/chrome";

export default function BrowseLayout({ children, modal }: LayoutProps<"/"> & { modal: React.ReactNode }) {
  return (
    <div style={{ background: "#000", color: "var(--ink)", minHeight: "100vh", overflowX: "clip" }}>
      {/* The nav reads the pathname; on routes with runtime params it streams in */}
      <Suspense fallback={<NavFallback />}>
        <TopNav />
      </Suspense>
      {children}
      {modal}
      <Footer />
      <div className="showm" style={{ height: 76 }} aria-hidden />
      <Suspense fallback={null}>
        <MobileTabBar />
      </Suspense>
    </div>
  );
}
