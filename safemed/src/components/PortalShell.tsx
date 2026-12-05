import type { ReactNode } from 'react';
import { AVATAR_PHARMACIST_IMG } from '../data/safemedSeed';
import type { AppScreen } from '../types/safemed';
import { SafeImage } from './SafeImage';

interface PortalShellProps {
  activeScreen: Exclude<AppScreen, 'landing'>;
  onNavigate: (screen: AppScreen) => void;
  mobileMenuOpen: boolean;
  header: ReactNode;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: Exclude<AppScreen, 'landing'>; label: string; icon: string }> = [
  { id: 'dashboard', label: 'Safety Analysis', icon: 'dashboard' },
  { id: 'upload', label: 'Prescription Scan', icon: 'document_scanner' },
  { id: 'analysis-result', label: 'Analysis Result', icon: 'assignment_turned_in' },
  { id: 'medicine-details', label: 'Medicine Details', icon: 'medication' },
  { id: 'history', label: 'History & Reports', icon: 'history' },
  { id: 'database', label: 'SQL Database', icon: 'database' },
];

export function PortalShell({
  activeScreen,
  onNavigate,
  mobileMenuOpen,
  header,
  children,
}: PortalShellProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Persistent Left Sidebar */}
      <aside
        id="sidebar"
        className="hidden lg:flex lg:w-64 lg:shrink-0 min-h-screen flex-col justify-between bg-light-surface-container-lowest border-r border-light-outline-variant/50 p-gutter-lg sticky top-0 h-screen"
      >
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-left flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm cursor-pointer"
          >
            <div className="w-10 h-10 rounded-DEFAULT bg-light-primary flex items-center justify-center text-light-on-primary shadow-sm shrink-0">
              <span
                className="material-symbols-outlined text-headline-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                verified_user
              </span>
            </div>
            <div>
              <span className="font-headline text-title-lg text-light-on-surface block leading-none">
                SafeMed
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Clinical Portal
              </span>
            </div>
          </button>

          {/* Navigation */}
          <nav aria-label="Dashboard navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeScreen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full text-left flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pharmacist Profile Footer */}
        <div className="pt-gutter-lg border-t border-light-outline-variant/50 flex items-center gap-gutter-sm">
          <SafeImage
            src={AVATAR_PHARMACIST_IMG}
            alt="Rohan Deshmukh"
            className="w-10 h-10 rounded-full object-cover shrink-0"
            fallbackIcon="person"
          />
          <div className="min-w-0">
            <p className="font-label text-label-lg text-light-on-surface truncate">
              Rohan Deshmukh
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
              Chief Pharmacist
            </p>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-light-surface/90 backdrop-blur-md border-b border-light-outline-variant/40 px-gutter-md lg:px-gutter-xl py-gutter-md">
          {header}

          {mobileMenuOpen && (
            <nav
              id="mobile-nav"
              aria-label="Mobile dashboard navigation"
              className="lg:hidden mt-gutter-md pt-gutter-md border-t border-light-outline-variant/40 flex flex-wrap gap-gutter-xs"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeScreen;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md whitespace-nowrap cursor-pointer"
              >
                Home
              </button>
            </nav>
          )}
        </header>

        {children}
      </div>
    </div>
  );
}
