"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Scrolls naturally with the page from top-aligned position, and once the bottom
 * of the sidebar reaches the bottom of the viewport, sticks cleanly in place
 * while the center column continues scrolling.
 */
export default function StickySidebar({ children, className = "", topOffset = 172 }) {
  const ref = useRef(null);
  const [stickyTop, setStickyTop] = useState(topOffset);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const updateTop = () => {
      if (window.innerWidth < 1024) {
        setStickyTop(topOffset);
        return;
      }
      const vh = window.innerHeight;
      const height = el.offsetHeight;
      const computed = Math.min(topOffset, vh - height - 16);
      setStickyTop(computed);
    };

    updateTop();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateTop) : null;
    if (ro) ro.observe(el);
    window.addEventListener("resize", updateTop);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateTop);
    };
  }, [topOffset]);

  return (
    <aside
      ref={ref}
      style={{ top: `${stickyTop}px` }}
      className={`lg:sticky self-start z-10 ${className}`}
    >
      {children}
    </aside>
  );
}
