import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { useAchievements } from "@/hooks/use-achievements";
import { newlyUnlocked, parseSeen, seenKey } from "@/lib/achievements";
import { playLevelUp } from "@/lib/sfx";

/**
 * Shows a toast when the signed-in user unlocks an achievement. Already-earned
 * ones are remembered per user in this browser so they are announced only once;
 * the first check on a browser records silently. Renders nothing.
 */
export function AchievementWatcher() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { list } = useAchievements(user?.id ?? null, { poll: true });

  useEffect(() => {
    if (!user || !list) return;
    const key = seenKey(user.id);
    const seen = parseSeen(window.localStorage.getItem(key));
    const unlocked = list.filter((a) => a.unlocked).map((a) => a.id);
    window.localStorage.setItem(key, JSON.stringify([...new Set([...(seen ?? []), ...unlocked])]));
    if (seen === null) return;

    const fresh = newlyUnlocked(seen, unlocked);
    if (fresh.length === 0) return;
    playLevelUp();
    for (const id of fresh) {
      const a = list.find((x) => x.id === id)!;
      toast.success(`Nova conquista: ${a.title}`, {
        icon: <span className="text-lg leading-none">{a.emoji}</span>,
        description: a.description,
        duration: 7000,
        className: "border-gold/60 shadow-gold",
        action: {
          label: "Ver no perfil",
          onClick: () => void navigate({ to: "/", search: { tab: "perfil" } }),
        },
      });
    }
  }, [user, list, navigate]);

  return null;
}
