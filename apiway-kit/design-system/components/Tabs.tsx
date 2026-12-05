/**
 * Tabs of one page (the account page: Profile · Billing · Usage …): underlined words, the current one
 * black. Each tab is a real link — the tab lives in the address (`?tab=billing`), so it can be opened,
 * shared and sent to. On a narrow screen the row wraps; it never scrolls sideways.
 */

import Link from "next/link";

export type TabItem = { key: string; label: string; href: string };

export function Tabs({ tabs, active, ariaLabel }: { tabs: TabItem[]; active: string; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className="flex flex-wrap gap-x-6 gap-y-1 border-b border-app-edge">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === active ? "page" : undefined}
          className={
            "app-tab-link -mb-px whitespace-nowrap border-b-2 px-0.5 pb-2.5 pt-1 text-[14px] leading-5 transition-colors " +
            (tab.key === active ? "border-app-foreground font-medium text-app-foreground" : "border-transparent text-app-ink-muted hover:text-app-foreground")
          }
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
