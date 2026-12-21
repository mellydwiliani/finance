import Sidebar from '@/components/Sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout">
      <Sidebar authEnabled={Boolean(process.env.APP_PASSWORD)} />
      <main className="main">{children}</main>
    </div>
  );
}
