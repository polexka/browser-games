import { useEffect, useState } from "react";
import type { RefObject } from "react";

/** Место под карты в колонке: сколько можно отдать на сдвиги, не считая высоты нижней карты. */
export function useStackRoom(ref: RefObject<HTMLElement | null>): number {
  const [room, setRoom] = useState(Infinity);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const cardHeight = parseFloat(getComputedStyle(el).getPropertyValue("--card-h"));
      setRoom(entry.contentRect.height - cardHeight);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return room;
}
