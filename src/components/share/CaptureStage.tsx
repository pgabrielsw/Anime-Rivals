import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

import { captureNode } from "@/lib/export-image";

/** Renders a share card off-screen at full export size so it can be captured. */
export function CaptureStage({
  children,
  nodeRef,
}: {
  children: ReactNode;
  nodeRef: RefObject<HTMLDivElement | null>;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div
      aria-hidden
      data-capture-stage
      style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}
    >
      <div ref={nodeRef} style={{ display: "inline-block" }}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

type CaptureState = {
  blob: Blob | null;
  url: string | null;
  busy: boolean;
  error: boolean;
};

/**
 * Pre-generates the PNG while `enabled`, regenerating when `key` changes, so a
 * later click can download it instantly (keeps the browser's user activation).
 */
export function useCapturedImage(enabled: boolean, key: string) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CaptureState>({
    blob: null,
    url: null,
    busy: false,
    error: false,
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setState((s) => ({ ...s, busy: true, error: false }));
    const timer = setTimeout(async () => {
      const node = nodeRef.current;
      if (!node) return;
      try {
        const blob = await captureNode(node);
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setState((prev) => {
          if (prev.url) URL.revokeObjectURL(prev.url);
          return { blob, url, busy: false, error: false };
        });
      } catch (err) {
        console.error(err);
        if (!cancelled) setState((s) => ({ ...s, busy: false, error: true }));
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, key, attempt]);

  // Free the preview URL when the dialog closes.
  useEffect(() => {
    if (enabled) return;
    setState((prev) => {
      if (prev.url) URL.revokeObjectURL(prev.url);
      return { blob: null, url: null, busy: false, error: false };
    });
  }, [enabled]);

  return { nodeRef, ...state, retry: () => setAttempt((n) => n + 1) };
}
