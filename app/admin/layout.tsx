import type { Metadata } from 'next'
import { AdminSidebar } from './AdminSidebar'

export const metadata: Metadata = { title: 'Admin — Jafui Ecobags' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-[#F4F4F4]">
      <AdminSidebar />
      {/* pt-12 on mobile offsets the fixed top bar; removed on md+ where sidebar is visible */}
      <main className="flex-1 min-w-0 overflow-x-clip p-4 pt-16 md:pt-8 md:p-8">{children}</main>
    </div>
  )
}
