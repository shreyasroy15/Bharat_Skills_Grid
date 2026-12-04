import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Wrench,
  Image,
  Search,
  FileCheck2,
  FolderKanban,
  CheckCircle2,
  IndianRupee,
  Wallet,
  Star,
  Award,
  Bell,
  MessageSquare,
  Settings,
  PlusCircle,
  Users,
  ShieldCheck,
  BarChart3,
  AlertTriangle,
  Tags,
  ClipboardList,
} from 'lucide-react';
import { Header } from './Header';

interface NavLinkItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const WORKER_LINKS: NavLinkItem[] = [
  { to: '/worker/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/worker/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  { to: '/worker/skills', label: 'My Skills', icon: <Wrench className="h-4 w-4" /> },
  { to: '/worker/portfolio', label: 'Portfolio', icon: <Image className="h-4 w-4" /> },
  { to: '/worker/explore', label: 'Explore Gigs', icon: <Search className="h-4 w-4" /> },
  { to: '/worker/bids', label: 'My Bids', icon: <FileCheck2 className="h-4 w-4" /> },
  { to: '/worker/projects', label: 'Active Projects', icon: <FolderKanban className="h-4 w-4" /> },
  { to: '/worker/completed', label: 'Completed Projects', icon: <CheckCircle2 className="h-4 w-4" /> },
  { to: '/worker/earnings', label: 'Earnings', icon: <IndianRupee className="h-4 w-4" /> },
  { to: '/worker/wallet', label: 'Wallet', icon: <Wallet className="h-4 w-4" /> },
  { to: '/worker/reviews', label: 'Reviews', icon: <Star className="h-4 w-4" /> },
  { to: '/worker/badges', label: 'Credibility Badges', icon: <Award className="h-4 w-4" /> },
  { to: '/worker/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { to: '/worker/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
  { to: '/worker/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

const CLIENT_LINKS: NavLinkItem[] = [
  { to: '/client/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/client/post-gig', label: 'Post a Gig', icon: <PlusCircle className="h-4 w-4" /> },
  { to: '/client/projects', label: 'My Projects', icon: <FolderKanban className="h-4 w-4" /> },
  { to: '/client/applications', label: 'Manage Applications', icon: <FileCheck2 className="h-4 w-4" /> },
  { to: '/client/workers', label: 'Worker Discovery', icon: <Users className="h-4 w-4" /> },
  { to: '/client/milestones', label: 'Milestones', icon: <CheckCircle2 className="h-4 w-4" /> },
  { to: '/client/payments', label: 'Payment History', icon: <IndianRupee className="h-4 w-4" /> },
  { to: '/client/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
  { to: '/client/reviews', label: 'Reviews', icon: <Star className="h-4 w-4" /> },
  { to: '/client/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

const ADMIN_LINKS: NavLinkItem[] = [
  { to: '/admin', label: 'Admin Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/users', label: 'User Management', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/verifications', label: 'Worker Verification', icon: <ShieldCheck className="h-4 w-4" /> },
  { to: '/admin/clients', label: 'Client Management', icon: <User className="h-4 w-4" /> },
  { to: '/admin/gigs', label: 'Gig Management', icon: <FolderKanban className="h-4 w-4" /> },
  { to: '/admin/categories', label: 'Categories', icon: <Tags className="h-4 w-4" /> },
  { to: '/admin/payments', label: 'Payments', icon: <IndianRupee className="h-4 w-4" /> },
  { to: '/admin/disputes', label: 'Disputes', icon: <AlertTriangle className="h-4 w-4" /> },
  { to: '/admin/reviews', label: 'Reviews', icon: <Star className="h-4 w-4" /> },
  { to: '/admin/reports', label: 'Reports', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: <FileCheck2 className="h-4 w-4" /> },
  { to: '/admin/settings', label: 'Platform Settings', icon: <Settings className="h-4 w-4" /> },
];

export function DashboardLayout({
  portal,
  title,
  subtitle,
  children,
}: {
  portal: 'worker' | 'client' | 'admin';
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const location = useLocation();
  const links =
    portal === 'admin' ? ADMIN_LINKS : portal === 'client' ? CLIENT_LINKS : WORKER_LINKS;
  const accentColor =
    portal === 'admin'
      ? 'bg-[#17211C] text-white'
      : portal === 'client'
        ? 'bg-[#047857] text-white'
        : 'bg-[#EA580C] text-white';

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-[#EFE7D6] bg-white p-3 shadow-xs">
            <p className="mb-2 px-3 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
              {portal} workspace
            </p>
            <nav className="flex flex-wrap gap-1 lg:flex-col">
              {links.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? accentColor
                        : 'text-[#17211C]/80 hover:bg-[#F9F5EB] hover:text-[#17211C]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#17211C]">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#4A5A52]">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
