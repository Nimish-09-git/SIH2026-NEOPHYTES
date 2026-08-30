import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useProcure } from '../../context/ProcureContext';
import { getDepartmentLabel } from '../../i18n/translations';
import {
  Search,
  Bell,
  LogOut,
  Building2,
  Menu,
  X,
  ShieldCheck,
  LayoutDashboard,
  FileSpreadsheet,
  Grid3X3,
  BarChart3,
  ChevronDown,
} from 'lucide-react';
import { NotificationDrawer } from '../common/NotificationDrawer';
import { GovEmblem } from '../common/GovEmblem';
import { GovShasanBadge } from '../common/GovShasanBadge';

export const Header: React.FC = () => {
  const {
    currentOfficer,
    logout,
    notifications,
    tenders,
    biddersByTender,
    globalSearchQuery,
    setGlobalSearchQuery,
    t,
  } = useProcure();

  const navigate = useNavigate();
  const location = useLocation();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const searchResults = React.useMemo(() => {
    if (!globalSearchQuery.trim()) return [];
    const query = globalSearchQuery.toLowerCase();
    const tenderMatches = tenders
      .filter(
        (tender) =>
          tender.title.toLowerCase().includes(query) ||
          tender.gemTenderNo.toLowerCase().includes(query)
      )
      .map((tender) => ({
        type: 'TENDER',
        title: tender.title,
        subtitle: tender.gemTenderNo,
        url: `/app/tenders/${tender.id}/bidders`,
      }));

    const bidderMatches: Array<{
      type: string;
      title: string;
      subtitle: string;
      url: string;
    }> = [];

    Object.entries(biddersByTender).forEach(([tId, bList]) => {
      bList.forEach((b) => {
        if (
          b.companyName.toLowerCase().includes(query) ||
          b.panNumber.toLowerCase().includes(query) ||
          b.gstNumber.toLowerCase().includes(query)
        ) {
          bidderMatches.push({
            type: 'BIDDER',
            title: b.companyName,
            subtitle: `GSTIN: ${b.gstNumber} • Score: ${b.complianceScore}%`,
            url: `/app/tenders/${tId}/bidders/${b.id}/risk-score`,
          });
        }
      });
    });

    return [...tenderMatches, ...bidderMatches].slice(0, 6);
  }, [globalSearchQuery, tenders, biddersByTender]);

  const handleSearchResultClick = (url: string) => {
    setGlobalSearchQuery('');
    setIsSearchFocused(false);
    navigate(url);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    {
      to: '/app/dashboard',
      label: t('nav_dashboard', 'Dashboard'),
      icon: LayoutDashboard,
      active: location.pathname === '/app/dashboard',
    },
    {
      to: '/app/tenders',
      label: t('nav_tenders', 'Tender Registry'),
      icon: FileSpreadsheet,
      active: location.pathname.startsWith('/app/tenders'),
    },
    {
      to: '/app/matrix',
      label: t('nav_matrix', 'Comparison Matrix'),
      icon: Grid3X3,
      active: location.pathname.startsWith('/app/matrix'),
    },
    {
      to: '/app/stats',
      label: t('nav_stats', 'Stats'),
      icon: BarChart3,
      active: location.pathname.startsWith('/app/stats'),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0B1F3A] text-white border-b border-[#132B4F] shadow-md">
        {/* Top Header Row */}
        <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Government Emblem + ProcureAI Authority Seal */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors md:hidden"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-3">
              <GovShasanBadge size="md" theme="dark" />
              <div className="h-7 w-[1px] bg-white/20 hidden sm:block" />
              <div
                onClick={() => navigate('/app/dashboard')}
                className="flex items-center gap-2.5 cursor-pointer select-none hover:opacity-90 transition-opacity"
              >
                <GovEmblem size="sm" variant="emblem" />
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-sm sm:text-base text-white tracking-tight">GeM ProcureAI</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-400 text-navy-950 border border-amber-300 font-mono tracking-wide">
                      {t('portal_version', 'v2.0')}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 uppercase tracking-wider font-semibold hidden sm:block">
                    {t('procurement_support_portal', 'Procurement Decision Support Portal')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Center: Global Search Bar */}
          <div className="hidden lg:flex flex-1 max-w-md mx-4 relative">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t('search_placeholder_header', 'Search tenders, suppliers, or GSTIN...')}
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-white/[0.07] border border-white/[0.15] rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-accent focus:bg-white/[0.12] transition-all"
              />
            </div>

            {/* Live Search Dropdown */}
            {isSearchFocused && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white text-navy-900 rounded-xl shadow-modal border border-slate-200 overflow-hidden z-50 animate-in fade-in duration-100">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  {t('direct_matches', 'Direct Registry Matches')} ({searchResults.length})
                </div>
                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {searchResults.map((item, idx) => (
                    <button
                      key={idx}
                      onMouseDown={() => handleSearchResultClick(item.url)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50/80 transition-colors flex items-center justify-between group"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-xs font-semibold text-navy-900 truncate group-hover:text-primary">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-content-muted font-mono truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                        {item.type}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Section: Ministry Scope Badge, Notifications, Officer Profile */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Ministry Session Indicator */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/60 border border-blue-500/30 text-blue-100 text-xs">
              <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-semibold truncate max-w-[220px]" title={currentOfficer.department}>
                {getDepartmentLabel(currentOfficer.department, t)}
              </span>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center animate-pulse border-2 border-[#0B1F3A]">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Officer Profile Menu Toggle */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-white/[0.08] transition-colors border border-transparent hover:border-white/[0.1]"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-accent to-amber-300 text-navy-950 flex items-center justify-center font-bold text-xs shadow-inner">
                  {currentOfficer.name.charAt(0)}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-white leading-none truncate max-w-[130px]">
                    {currentOfficer.name}
                  </div>
                  <div className="text-[10px] text-amber-300 font-mono font-medium leading-none mt-1">
                    @{currentOfficer.username || currentOfficer.email.split('@')[0]}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white text-navy-900 rounded-xl shadow-modal border border-slate-200 py-2 z-50 animate-in fade-in duration-100">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {t('authorized_session', 'Authorized Session')}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-navy-900 mt-1">{currentOfficer.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 font-mono text-xs text-slate-600">
                      <span className="text-primary font-bold">@{currentOfficer.username || currentOfficer.email.split('@')[0]}</span>
                      <span>•</span>
                      <span className="text-[11px] text-slate-500">{currentOfficer.employeeId}</span>
                    </div>
                    <p className="text-xs text-content-muted font-mono mt-0.5">{currentOfficer.email}</p>
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60">
                      <span className="text-[10px] text-slate-500 font-semibold block">{t('assigned_ministry_scope', 'Assigned Ministry Scope')}:</span>
                      <span className="text-xs font-bold text-primary block mt-0.5">
                        {getDepartmentLabel(currentOfficer.department, t)}
                      </span>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={handleLogout}
                      className="w-full px-3 py-2 text-xs font-semibold text-danger hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('sign_out_portal', 'Sign Out from Portal')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Primary Horizontal Navigation Bar */}
        <div className="hidden md:flex items-center px-4 sm:px-6 bg-[#071527] border-t border-[#132B4F]">
          <nav className="flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all relative border-b-2 ${
                      isActive || link.active
                        ? 'text-white border-amber-400 bg-white/[0.08]'
                        : 'text-slate-300 border-transparent hover:text-white hover:bg-white/[0.04]'
                    }`
                  }
                >
                  <Icon className={`w-4 h-4 ${link.active ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 text-[11px] text-slate-400 font-mono py-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Security: IT Act 2000 / GFR-2017</span>
          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-[#071527] border-t border-[#132B4F] px-4 py-3 space-y-1.5 animate-in slide-in-from-top-2 duration-150">
            <div className="pb-2 mb-2 border-b border-white/[0.1]">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">{t('assigned_ministry_scope', 'Assigned Ministry Scope')}:</span>
              <span className="text-xs font-bold text-amber-300 block">{getDepartmentLabel(currentOfficer.department, t)}</span>
            </div>

            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                      isActive || link.active
                        ? 'bg-amber-400/20 text-white border border-amber-400/40'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  <Icon className={`w-4 h-4 ${link.active ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}

            <div className="pt-2 mt-2 border-t border-white/[0.1]">
              <button
                onClick={handleLogout}
                className="w-full px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/40 rounded-lg transition-colors flex items-center gap-2 text-left"
              >
                <LogOut className="w-4 h-4" />
                {t('sign_out_portal', 'Sign Out from Portal')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Notifications Drawer */}
      <NotificationDrawer isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />
    </>
  );
};
