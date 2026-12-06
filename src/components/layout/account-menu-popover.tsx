"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ToggleEvent,
} from "react";

import { signOutAction } from "@/app/connexion/sign-out-action";
import { SIGN_IN_PATH, SIGN_UP_PATH, TEACHER_HOME_PATH } from "@/lib/config/accounts";

import {
  applyThemePreference,
  readThemePreference,
  THEME_CHANGE_EVENT,
  type ThemePreference,
} from "./theme";

/** Gap between the button and the menu, in pixels. */
const MENU_OFFSET_PX = 8;

const THEME_CHOICES: readonly { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
  { value: "system", label: "Système" },
];

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const ITEM = `flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm font-bold text-foreground transition-colors duration-150 hover:bg-muted ${FOCUS}`;

function subscribeToTheme(onChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * Round account button and its menu (native Popover API: Escape, outside click
 * and top layer come for free). Signed in: "Mes cours", theme, sign out.
 * Signed out: sign in, sign up, theme. The menu is placed under the button each
 * time it opens, because a popover in the top layer ignores the page layout.
 */
export function AccountMenuPopover({ account }: { account: { displayName: string } | null }) {
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Server snapshot "system" matches the first client render; the stored value shows after.
  const preference = useSyncExternalStore(subscribeToTheme, readThemePreference, () => "system");

  const stopTrackingRef = useRef<(() => void) | null>(null);

  /** Puts the menu under the button; the top layer ignores the page layout. */
  const place = useCallback(() => {
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!button || !menu) return;
    const rect = button.getBoundingClientRect();
    menu.style.top = `${rect.bottom + MENU_OFFSET_PX}px`;
    menu.style.right = `${document.documentElement.clientWidth - rect.right}px`;
  }, []);

  const stopTracking = useCallback(() => {
    stopTrackingRef.current?.();
    stopTrackingRef.current = null;
  }, []);

  // Placing before the first paint (beforetoggle) avoids a flash at the default position.
  function handleBeforeToggle(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState === "open") place();
  }

  // While open, keep the menu attached to the button on scroll and resize.
  function handleToggle(event: ToggleEvent<HTMLDivElement>) {
    stopTracking();
    if (event.newState !== "open") return;
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true, capture: true });
    stopTrackingRef.current = () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }

  useEffect(() => stopTracking, [stopTracking]);

  const closeMenu = () => menuRef.current?.hidePopover();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={menuId}
        aria-label={account ? `Menu du compte de ${account.displayName}` : "Menu du compte"}
        className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-bold text-foreground transition-colors duration-150 hover:border-border-strong ${FOCUS}`}
      >
        {account ? (
          <span aria-hidden="true">
            {account.displayName.trim().charAt(0).toUpperCase() || "?"}
          </span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        )}
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="dialog"
        aria-label="Menu du compte"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        className="m-0 w-64 max-w-[calc(100vw-2rem)] inset-auto rounded-md border border-border bg-card p-2 text-foreground"
      >
        <ul className="flex flex-col gap-1">
          {account ? (
            <li>
              <Link href={TEACHER_HOME_PATH} onClick={closeMenu} className={ITEM}>
                Mes cours
              </Link>
            </li>
          ) : (
            <>
              <li>
                <Link href={SIGN_IN_PATH} onClick={closeMenu} className={ITEM}>
                  Se connecter
                </Link>
              </li>
              <li>
                <Link href={SIGN_UP_PATH} onClick={closeMenu} className={ITEM}>
                  Créer un compte
                </Link>
              </li>
            </>
          )}
        </ul>
        <div
          role="group"
          aria-labelledby={`${menuId}-theme`}
          className="mt-1 border-t border-border pt-2"
        >
          <p
            id={`${menuId}-theme`}
            className="px-3 pb-1 text-xs font-bold uppercase text-muted-foreground"
          >
            Thème
          </p>
          <div className="grid grid-cols-3 gap-1">
            {THEME_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                aria-pressed={preference === choice.value}
                onClick={() => applyThemePreference(choice.value)}
                className={`inline-flex min-h-11 items-center justify-center rounded-md px-1 text-sm font-bold transition-colors duration-150 ${FOCUS} ${
                  preference === choice.value
                    ? "bg-primary-soft text-primary-strong"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
        {account ? (
          <form
            action={signOutAction}
            onSubmit={closeMenu}
            className="mt-1 border-t border-border pt-2"
          >
            <button type="submit" className={ITEM}>
              Se déconnecter
            </button>
          </form>
        ) : null}
      </div>
    </>
  );
}
