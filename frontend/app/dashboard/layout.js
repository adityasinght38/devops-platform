'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '../../lib/auth-context';
import { Rocket, LayoutDashboard, FolderGit2, GitBranch, LogOut } from 'lucide-react';

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Projects', href: '/dashboard/projects', icon: FolderGit2 },
  { label: 'Deployments', href: '/dashboard/deployments', icon: GitBranch },
];

function DashboardInner({ children }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <Rocket size={24} className="text-primary-500 animate-bounce" />
    </div>
  );
  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-gray-950">
      <aside className="w-52 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col h-screen sticky top-0">
        <div className="p-4 border-b border-gray-800">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <Rocket size={16} className="text-gray-900" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">DeployHub</p>
              <p className="text-xs text-gray-600">v1.0.0</p>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 mt-2">
          {navItems.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
                pathname === href ? 'bg-primary-500/10 text-primary-400 font-medium border border-primary-500/20' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}>
              <Icon size={16} />{label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center text-gray-900 text-xs font-bold flex-shrink-0">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-300 truncate">{user?.name}</p>
              <p className="text-xs text-gray-600">{user?.role}</p>
            </div>
            <button onClick={logout} className="text-gray-600 hover:text-red-400 transition-colors"><LogOut size={14} /></button>
          </div>
        </div>
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6 flex-shrink-0">
          <p className="text-sm text-gray-500">{{ '/dashboard': 'Overview', '/dashboard/projects': 'Projects', '/dashboard/deployments': 'Deployments' }[pathname] || 'DeployHub'}</p>
          <Link href="/dashboard/projects/new" className="btn btn-primary text-xs py-1.5">+ New Project</Link>
        </div>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return <AuthProvider><DashboardInner>{children}</DashboardInner></AuthProvider>;
}
