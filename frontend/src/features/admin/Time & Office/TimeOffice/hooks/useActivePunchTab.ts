import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/** Keeps the selected Punch Process tab visible when its route remounts on mobile. */
export function useActivePunchTab() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;

      const currentPath = pathname.replace(/\/$/, "");
      const activeTab = Array.from(container.querySelectorAll<HTMLAnchorElement>("a")).find(
        (link) => link.pathname.replace(/\/$/, "") === currentPath,
      );
      if (!activeTab) return;

      const containerBounds = container.getBoundingClientRect();
      const tabBounds = activeTab.getBoundingClientRect();
      let delta = 0;
      if (tabBounds.left < containerBounds.left) {
        delta = tabBounds.left - containerBounds.left - 12;
      } else if (tabBounds.right > containerBounds.right) {
        delta = tabBounds.right - containerBounds.right + 12;
      }
      if (delta !== 0) {
        container.scrollTo({
          left: Math.max(0, container.scrollLeft + delta),
          behavior: "auto",
        });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return containerRef;
}
