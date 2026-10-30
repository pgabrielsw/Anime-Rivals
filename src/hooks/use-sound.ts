import { useSyncExternalStore } from "react";

import { getMuted, subscribeSound } from "@/lib/sfx";

export function useSoundMuted() {
  return useSyncExternalStore(subscribeSound, getMuted, () => false);
}
