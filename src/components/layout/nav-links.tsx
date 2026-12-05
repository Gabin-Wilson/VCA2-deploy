"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";

const NAV = [
  { href: LIBRARY_PATH, label: "Bibliothèque" },
  { href: TEACHER_HOME_PATH, label: "Espace prof" },
] as const;

/** Links of the site header; with `highlightCurrent`, the current section is marked. */
export function NavLinks({ highlightCurrent = false }: { highlightCurrent?: boolean }) {
  return NAV.map((item) =>
    highlightCurrent ? (
      <CurrentAwareLink key={item.href} href={item.href} label={item.label} />
    ) : (
      <NavLink key={item.href} href={item.href} label={item.label} active={false} />
    ),
  );
}

function CurrentAwareLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return <NavLink href={href} label={label} active={active} />;
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm font-bold sm:px-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-base ${
        active
          ? "bg-primary-soft text-primary-strong"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}
