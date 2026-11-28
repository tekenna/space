import type { Metadata } from "next";
import { NotificationList } from "@/components/viewer/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <main className="page" style={{ paddingTop: 100, maxWidth: 720 }}>
      <div className="panel overflow-hidden">
        <NotificationList />
      </div>
    </main>
  );
}
