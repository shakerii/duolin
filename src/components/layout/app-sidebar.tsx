"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { APP_NAV_ITEMS } from "./nav-items";

type AppSidebarProps = {
  userName: string;
};

export function AppSidebar({ userName }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex w-full flex-col border-b border-border bg-card md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="px-5 py-5">
        <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
          Duolin
        </Link>
        <p className="mt-1 text-sm text-muted-foreground">Adaptive language practice</p>
      </div>
      <nav aria-label="Primary" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
        {APP_NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors",
                active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <span>{item.label}</span>
              {!item.available ? <Badge>Soon</Badge> : null}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden border-t border-border px-5 py-4 md:block">
        <p className="truncate text-sm font-medium">{userName}</p>
        <div className="mt-3">
          <SignOutButton />
        </div>
      </div>
      <div className="border-t border-border px-5 py-3 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium">{userName}</p>
          <SignOutButton />
        </div>
      </div>
    </aside>
  );
}
