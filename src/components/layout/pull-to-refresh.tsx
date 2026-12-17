"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PULL_THRESHOLD = 68;
const MAX_PULL = 110;
const REFRESH_HOLD_MS = 650;

function hasScrollableAncestor(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      el.scrollHeight > el.clientHeight &&
      el.scrollTop > 0
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function PullToRefresh() {
  const router = useRouter();
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const distanceRef = useRef(0);
  const refreshingRef = useRef(false);

  useEffect(() => {
    refreshingRef.current = refreshing;
  }, [refreshing]);

  useEffect(() => {
    function onTouchStart(event: TouchEvent) {
      if (refreshingRef.current) return;
      if (window.scrollY > 0) return;
      if (event.touches.length !== 1) return;
      if (hasScrollableAncestor(event.target)) return;

      const touch = event.touches[0]!;
      startYRef.current = touch.clientY;
      startXRef.current = touch.clientX;
      pullingRef.current = false;
      distanceRef.current = 0;
    }

    function onTouchMove(event: TouchEvent) {
      if (startYRef.current === null || startXRef.current === null) return;
      if (refreshingRef.current) return;
      if (window.scrollY > 0) {
        startYRef.current = null;
        startXRef.current = null;
        pullingRef.current = false;
        distanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      const touch = event.touches[0];
      if (!touch) return;

      const deltaY = touch.clientY - startYRef.current;
      const deltaX = Math.abs(touch.clientX - startXRef.current);

      if (!pullingRef.current) {
        if (deltaY > 8 && deltaY > deltaX * 1.4) {
          pullingRef.current = true;
        } else if (deltaX > 12 || deltaY < -4) {
          startYRef.current = null;
          startXRef.current = null;
          return;
        } else {
          return;
        }
      }

      if (deltaY <= 0) {
        distanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      const damped = Math.min(MAX_PULL, deltaY * 0.48);
      distanceRef.current = damped;
      setPullDistance(damped);
    }

    function onTouchEnd() {
      const distance = distanceRef.current;
      startYRef.current = null;
      startXRef.current = null;
      pullingRef.current = false;
      distanceRef.current = 0;

      if (refreshingRef.current) return;

      if (distance >= PULL_THRESHOLD) {
        setRefreshing(true);
        setPullDistance(52);
        router.refresh();
        window.setTimeout(() => {
          setRefreshing(false);
          setPullDistance(0);
        }, REFRESH_HOLD_MS);
      } else {
        setPullDistance(0);
      }
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [router]);

  const visible = pullDistance > 4 || refreshing;
  const progress = Math.min(1, pullDistance / PULL_THRESHOLD);
  const rotation = refreshing ? 0 : progress * 270;

  if (!visible) return null;

  return (
    <div
      aria-hidden={!refreshing}
      role={refreshing ? "status" : undefined}
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center pt-safe"
      style={{
        transform: `translate3d(0, ${Math.max(8, pullDistance - 12)}px, 0)`,
        transition:
          pullingRef.current && !refreshing ? "none" : "transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)",
      }}
    >
      <div
        className="grid size-9 place-items-center rounded-full border border-line bg-surface shadow-float"
        style={{
          opacity: refreshing ? 1 : Math.min(1, progress * 1.15),
        }}
      >
        <RefreshCw
          className={`size-4 ${
            refreshing
              ? "animate-spin text-accent"
              : progress >= 1
                ? "text-accent"
                : "text-muted"
          }`}
          style={
            refreshing ? undefined : { transform: `rotate(${rotation}deg)` }
          }
          aria-hidden
        />
      </div>
    </div>
  );
}
