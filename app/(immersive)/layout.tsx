export default function ImmersiveLayout({ children }: LayoutProps<"/">) {
  return <div style={{ background: "#000", color: "var(--ink)", minHeight: "100vh", overflowX: "clip" }}>{children}</div>;
}
