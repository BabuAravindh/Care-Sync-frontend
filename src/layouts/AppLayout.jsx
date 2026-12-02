import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AppNavbar from './AppNavbar';
import AppSidebar from './AppSidebar';

export default function AppLayout({ links }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <AppNavbar onMenuClick={() => setSidebarOpen((v) => !v)} />
      <AppSidebar links={links} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="min-w-0 pt-20 pb-10 md:pl-64">
        <div className="mx-auto w-full max-w-7xl px-4 md:px-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
