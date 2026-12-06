"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

/** One tab: its id, its label in the bar, and the panel it shows. */
export interface TabItem {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

/** Props of {@link Tabs}. */
export interface TabsProps {
  items: TabItem[];
  /** Tab open on first render; the first one when absent or unknown. */
  defaultId?: string;
  /** Accessible name of the tab list. */
  label: string;
}

/** What a panel's content can do with the {@link Tabs} around it. */
export interface TabsControl {
  /** Opens the tab with this id, moves focus to it and scrolls the bar into view. */
  select: (id: string) => void;
}

const TabsContext = createContext<TabsControl | null>(null);

/**
 * Lets content inside a tab panel open another tab, for example a "see the
 * result" button. Returns `null` outside {@link Tabs}, so callers can hide it.
 */
export function useTabs(): TabsControl | null {
  return useContext(TabsContext);
}

/**
 * Tab bar and panels, following the ARIA tabs pattern: arrow keys, Home and
 * End move between tabs. Every panel stays rendered (hidden when inactive), so
 * forms keep what was typed when switching tabs.
 */
export function Tabs({ items, defaultId, label }: TabsProps) {
  const baseId = useId();
  const [active, setActive] = useState(
    items.some((item) => item.id === defaultId) ? defaultId : items[0]?.id,
  );
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  // On a narrow screen the bar scrolls sideways: keep the active tab in view.
  // Only the bar scrolls (no scrollIntoView, which could also move the page).
  useEffect(() => {
    const list = listRef.current;
    const tab = tabRefs.current[items.findIndex((item) => item.id === active)];
    if (!list || !tab) return;
    const left = tab.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left - 16;
    }
  }, [active, items]);

  // The caller is usually far down the previous panel: bring the bar to the top
  // so the new panel starts on screen, and move focus with it.
  const control: TabsControl = {
    select(id) {
      const index = items.findIndex((item) => item.id === id);
      if (index === -1) return;
      setActive(id);
      listRef.current?.scrollIntoView({ block: "start" });
      tabRefs.current[index]?.focus({ preventScroll: true });
    },
  };

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const target =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    setActive(items[target].id);
    tabRefs.current[target]?.focus();
  }

  return (
    <TabsContext value={control}>
      <div className="flex flex-col gap-6">
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {items.map((item, index) => {
            const selected = item.id === active;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(item.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`-mb-px inline-flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                  selected
                    ? "border-primary text-primary-strong"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {items.map((item) => (
          <div
            key={item.id}
            role="tabpanel"
            id={`${baseId}-panel-${item.id}`}
            aria-labelledby={`${baseId}-tab-${item.id}`}
            hidden={item.id !== active}
          >
            {item.content}
          </div>
        ))}
      </div>
    </TabsContext>
  );
}
