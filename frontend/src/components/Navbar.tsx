import { Calendar, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navBtn = (tab: ActiveTab, label: string, icon: React.ReactNode) => {
    const active = activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
          active
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`}
      >
        {icon}
        <span>{label}</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-amber-500 shadow-md">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">EventBook</span>
            <p className="text-xs text-slate-400">Live Ticketing Platform</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Primary navigation">
          {navBtn('events', 'Upcoming Events', <Calendar className="h-4 w-4" />)}
          {navBtn('bookings', 'My Bookings', <Ticket className="h-4 w-4" />)}
          {user.role === 'admin' &&
            navBtn('admin', 'Admin Studio', <ShieldCheck className="h-4 w-4" />)}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 sm:flex">
            <UserIcon className="h-4 w-4 text-indigo-400" />
            <div className="text-left">
              <p className="text-xs font-semibold leading-none text-slate-100">{user.name}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider text-amber-400">
                {user.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-rose-500/60 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
