'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { 
  Menu, 
  LogOut, 
  Settings, 
  History, 
  FileText, 
  LayoutDashboard,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const user = session.user;

  const menuItems = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      show: true,
    },
    {
      href: '/dashboard/aspirasi/buat',
      label: 'Buat Aspirasi',
      icon: FileText,
      show: user.role === 'siswa',
    },
    {
      href: '/dashboard/histori',
      label: 'Histori',
      icon: History,
      show: true,
    },
    {
      href: '/dashboard/pengaturan',
      label: 'Pengaturan',
      icon: Settings,
      show: user.role === 'admin',
    },
  ].filter(item => item.show);

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    return pathname?.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col fixed left-0 top-0 h-full bg-white border-r border-gray-200 transition-all duration-300 z-40',
          sidebarCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Logo & Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {!sidebarCollapsed && (
              <Link href="/dashboard" className="flex-1">
                <div className="flex flex-col">
                  <span className="font-bold text-xl text-black">FixIT</span>
                  <p className="text-xs text-gray-500 -mt-0.5">Sistem Aspirasi Siswa</p>
                </div>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hover:bg-gray-100"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* User Info */}
        <div className={cn(
          'p-4 border-b border-gray-200',
          sidebarCollapsed && 'p-2'
        )}>
          {sidebarCollapsed ? (
            <div className="flex justify-center">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md">
                <span className="text-sm font-semibold text-white">
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-3 p-2 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100/50">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md flex-shrink-0">
                <span className="text-sm font-semibold text-white">
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-600 truncate">
                  {user.role === 'admin' ? 'Administrator' : user.kelas}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full justify-start h-12 transition-all duration-200',
                    sidebarCollapsed ? 'px-0 justify-center' : 'px-4',
                    active
                      ? 'bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 font-semibold'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <Icon className={cn(
                    'h-5 w-5',
                    sidebarCollapsed ? '' : 'mr-3',
                    active && 'text-blue-600'
                  )} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </Button>
              </Link>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className={cn(
          'p-4 border-t border-gray-200',
          sidebarCollapsed && 'p-2'
        )}>
          <Button
            variant="ghost"
            onClick={() => signOut({ callbackUrl: '/login' })}
            className={cn(
              'w-full text-red-600 hover:text-red-700 hover:bg-red-50 h-12',
              sidebarCollapsed ? 'px-0 justify-center' : 'justify-start px-4'
            )}
          >
            <LogOut className={cn(
              'h-5 w-5',
              !sidebarCollapsed && 'mr-3'
            )} />
            {!sidebarCollapsed && <span>Keluar</span>}
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center justify-between h-16 px-4">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <span className="font-bold text-lg text-black">FixIT</span>
          </Link>

          <div className="flex items-center space-x-2">
            {/* User Dropdown Mobile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-blue-50"
                >
                  <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md">
                    <span className="text-sm font-semibold text-white">
                      {user.name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-2">
                <DropdownMenuLabel className="text-xs text-gray-500 uppercase tracking-wider">
                  Akun Saya
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="p-3 cursor-default focus:bg-transparent">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-white">
                        {user.name?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{user.name}</p>
                      <p className="text-sm text-gray-600 truncate">{user.email}</p>
                      <div className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {user.role === 'admin' ? 'Administrator' : 'Siswa'}
                      </div>
                    </div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Menu Toggle */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-blue-50"
                >
                  <Menu className="h-6 w-6 text-gray-700" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] p-0">
                <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-blue-100/50">
                  <SheetTitle className="text-left font-bold text-gray-900">Menu Navigasi</SheetTitle>
                </SheetHeader>

                {/* User Info Mobile */}
                <div className="mx-4 mt-4 p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl border border-blue-200/50">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white font-bold text-lg">
                        {user.name?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate text-sm">{user.name}</p>
                      <p className="text-xs text-gray-600 truncate">
                        {user.role === 'admin' ? 'Administrator' : user.kelas}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Navigation Mobile */}
                <nav className="mt-6 px-4 flex flex-col space-y-1">
                  {menuItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    
                    return (
                      <Link 
                        key={item.href} 
                        href={item.href} 
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button 
                          variant="ghost" 
                          className={cn(
                            'w-full justify-start h-12 font-medium transition-all duration-200',
                            active
                              ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                              : 'text-gray-700 hover:bg-gray-100'
                          )}
                        >
                          <Icon className="w-5 h-5 mr-3" />
                          {item.label}
                        </Button>
                      </Link>
                    );
                  })}
                </nav>

                {/* Logout Mobile */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-gray-50/50">
                  <Button
                    variant="destructive"
                    className="w-full h-12 font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut({ callbackUrl: '/login' });
                    }}
                  >
                    <LogOut className="w-5 h-5 mr-2" />
                    Keluar
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          'transition-all duration-300',
          'lg:min-h-screen',
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
