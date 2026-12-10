import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { IndianRupee, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Outlet } from 'react-router';
import type { User } from './api';
import './AppLayout.css';

const themes = ['light', 'dark', 'system'] as const;
type Theme = typeof themes[number];

function readTheme(key: string): Theme {
  try {
    const stored = localStorage.getItem(key);
    return themes.find((theme) => theme === stored) ?? 'system';
  } catch {
    return 'system';
  }
}

export function AppLayout({ sidebar, error, user, onLogout }: {
  sidebar: ReactNode;
  error: string;
  user: User;
  onLogout: () => Promise<void>;
}) {
  const key = 'spendwise:appearance:' + user.id;
  const [theme, setTheme] = useState(() => readTheme(key));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebarElement = useRef<HTMLElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  const profile = useRef<HTMLDivElement>(null);
  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const MobileIcon = mobileOpen ? X : Menu;

  function chooseTheme(value: string) {
    const selected = themes.find((theme) => theme === value);
    if (!selected) return;
    setTheme(selected);
    try {
      localStorage.setItem(key, selected);
    } catch {
      // The current selection still works when browser storage is unavailable.
    }
  }

  function closeNavigation() {
    setMobileOpen(false);
    menuButton.current?.focus();
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onLogout();
    } finally {
      setSigningOut(false);
    }
  }

  return <div className="workspace" data-theme={theme} data-collapsed={collapsed} data-mobile-open={mobileOpen}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && !event.defaultPrevented && mobileOpen && !profile.current?.matches(':popover-open')) {
        closeNavigation();
      }
    }}>
    <header className="workspace-header">
      <button type="button" className="workspace-icon-button workspace-desktop-toggle"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}
        aria-controls="workspace-sidebar" onClick={() => setCollapsed(!collapsed)}>
        <SidebarIcon size={20} aria-hidden="true" />
      </button>
      <button ref={menuButton} type="button" className="workspace-icon-button workspace-mobile-toggle"
        aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileOpen}
        aria-controls="workspace-sidebar" onClick={() => {
          if (mobileOpen) closeNavigation();
          else {
            setMobileOpen(true);
            requestAnimationFrame(() => sidebarElement.current?.querySelector('a')?.focus());
          }
        }}>
        <MobileIcon size={20} aria-hidden="true" />
      </button>
      <div className="workspace-header-actions">
        <label className="workspace-theme">Theme
          <select value={theme} onChange={(event) => chooseTheme(event.currentTarget.value)}>
            <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
          </select>
        </label>
        <button ref={profileButton} type="button" className="workspace-profile-button" aria-label="Account options"
          popoverTarget="workspace-account" onClick={() => { if (mobileOpen) setMobileOpen(false); }}>
          <span aria-hidden="true">{[...user.fullName.trim()][0]?.toUpperCase() || 'S'}</span>
        </button>
        <div ref={profile} id="workspace-account" className="workspace-profile" popover="auto"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            profile.current?.hidePopover();
            profileButton.current?.focus();
          }}>
          <strong>{user.fullName}</strong>
          <p>{user.email}</p>
          <button type="button" disabled={signingOut} onClick={signOut}><LogOut size={16} aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
    </header>
    <aside ref={sidebarElement} className="sidebar" id="workspace-sidebar" onClick={(event) => {
      if (mobileOpen && event.target instanceof Element && event.target.closest('nav a')) closeNavigation();
    }} onSubmit={() => { if (mobileOpen) closeNavigation(); }}>
      <div className="workspace-brand">
        <span className="workspace-brand-icon"><IndianRupee size={19} aria-hidden="true" /></span>
        <span className="sidebar-label">SpendWise</span>
      </div>
      {sidebar}
    </aside>
    <main className="content" id="main">
      {error && <p role="alert" className="error">{error}</p>}
      <Outlet />
    </main>
  </div>;
}
