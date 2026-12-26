'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import AddTradeModal from '@/components/AddTradeModal';
import PasswordLock from '@/components/PasswordLock';
import './globals.css';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAddTradeOpen, setIsAddTradeOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const handleCollapseChange = (e: CustomEvent<boolean>) => {
      setIsCollapsed(e.detail);
    };
    window.addEventListener('sidebar-collapse-changed', handleCollapseChange as EventListener);
    return () => window.removeEventListener('sidebar-collapse-changed', handleCollapseChange as EventListener);
  }, []);

  return (
    <html lang="en">
      <body className="bg-[#F8F9FD] antialiased text-slate-800">
        <PasswordLock>
          <div className="flex min-h-screen">
            <Sidebar onOpenAddTrade={() => setIsAddTradeOpen(true)} />
            
            <main
              className={`flex-1 bg-[#F8F9FD] min-h-screen pt-16 lg:pt-0 transition-all duration-300 ease-in-out ${
                isCollapsed ? 'lg:pl-20' : 'lg:pl-64'
              }`}
            >
              {children}
            </main>
          </div>

          <AddTradeModal
            isOpen={isAddTradeOpen}
            onClose={() => setIsAddTradeOpen(false)}
          />
        </PasswordLock>
      </body>
    </html>
  );
}
