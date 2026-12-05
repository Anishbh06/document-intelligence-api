"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clearAuth, getToken } from "@/lib/auth";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Upload" },
  { href: "/documents", label: "Documents" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(Boolean(getToken()));
  }, [pathname]); // re-check on every route change

  const handleLogout = () => {
    clearAuth();
    setLoggedIn(false);
    // Hard navigation: router.push can lose a race against AuthGuard returning null.
    window.location.replace(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/login/`);
  };

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-6">
        <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap font-bold tracking-tight text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink font-serif text-base text-card">¶</span>
          Doc Intelligence
        </Link>
        <span className="hidden items-center gap-1.5 rounded-full bg-ok/10 px-2.5 py-0.5 text-xs font-bold text-ok sm:inline-flex">
          <i className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" />live
        </span>

        <nav className="ml-auto flex items-center gap-1 text-sm">
          {loggedIn &&
            NAV_LINKS.map((link) => {
              const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                    isActive ? "bg-ink text-card" : "text-mute hover:bg-card hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          {!loggedIn && (
            <>
              <a href="/documents/docs" className="rounded-full px-3 py-1.5 text-mute transition hover:bg-card hover:text-ink">Swagger</a>
              <a href="https://github.com/Anishbh06/document-intelligence-api" className="hidden rounded-full px-3 py-1.5 text-mute transition hover:bg-card hover:text-ink sm:inline">Source</a>
            </>
          )}
          <a href="/" className="hidden whitespace-nowrap rounded-full px-3 py-1.5 text-mute transition hover:bg-card hover:text-ink md:inline">All projects</a>
          {loggedIn && (
            <button
              onClick={handleLogout}
              className="ml-1 whitespace-nowrap rounded-full border border-line px-3.5 py-1.5 font-medium text-mute transition hover:bg-card hover:text-ink"
            >
              Sign out
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
