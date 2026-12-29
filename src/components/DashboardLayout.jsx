import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({
  panelTitle,
  navItems,
  pageTitle,
  headerAction,
  children,
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const profilePath =
    user?.role === 'admin' ? '/admin-sgpfcinud/profil' : '/formateur/profil';
  const isProfileActive = location.pathname === profilePath;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0A1324] text-[#E5E9F0]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <span className="text-sm font-extrabold uppercase tracking-wider text-white">
          {panelTitle}
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.to
            ? location.pathname === item.to
            : Boolean(item.active);

          if (item.onClick) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.onClick();
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#111D35] text-white'
                    : 'text-[#E5E9F0]/80 hover:bg-[#111D35]/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#6EA8F7]' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          }

          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#111D35] text-white'
                  : 'text-[#E5E9F0]/80 hover:bg-[#111D35]/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-[#6EA8F7]' : 'text-slate-400'
                  }`}
                />
                {item.label}
              </span>
              {item.badge > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-3">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 text-slate-400" />
            Voir le site
          </Link>
        </div>
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        <Link
          to={profilePath}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
            isProfileActive
              ? 'bg-[#111D35] text-white'
              : 'text-[#E5E9F0]/80 hover:bg-[#111D35]/70 hover:text-white'
          }`}
        >
          <User
            className={`h-4 w-4 ${
              isProfileActive ? 'text-[#6EA8F7]' : 'text-slate-400'
            }`}
          />
          Mon Profil
        </Link>

        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/login', { replace: true });
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex overflow-x-clip bg-[#F7F9FC]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
              {pageTitle}
            </h1>
          </div>

          {headerAction && (
            <div className="flex w-full justify-end sm:w-auto">
              {headerAction}
            </div>
          )}
        </header>

        <main className="flex-1 overflow-x-clip px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
