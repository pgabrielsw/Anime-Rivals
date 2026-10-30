import { useCallback, useEffect, useState } from "react";

import { SIGNATURE_KEY, normalizeSignature } from "@/lib/share";

const EVENT = "anime-signature-change";

/** The user's name printed on exported cards, remembered in localStorage. */
export function useSignature() {
  const [signature, setSignatureState] = useState("");

  useEffect(() => {
    const read = () => setSignatureState(window.localStorage.getItem(SIGNATURE_KEY) ?? "");
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);

  const setSignature = useCallback((value: string) => {
    const clean = normalizeSignature(value);
    setSignatureState(clean);
    window.localStorage.setItem(SIGNATURE_KEY, clean);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [signature, setSignature] as const;
}
