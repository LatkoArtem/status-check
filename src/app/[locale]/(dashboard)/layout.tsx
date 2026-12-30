import { Sidebar } from "~/components/layout/Sidebar";
import { Header } from "~/components/layout/Header";
import { Controls } from "~/components/layout/Controls";
import { OpenCard } from "~/components/commitment/CommitmentModal";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <div className="flex flex-1 max-md:pb-14">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <Controls>{children}</Controls>
        </main>
      </div>
      <OpenCard />
    </div>
  );
}
