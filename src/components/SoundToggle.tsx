import { useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSoundMuted } from "@/hooks/use-sound";
import { loadSoundPreference, playClick, setSoundMuted } from "@/lib/sfx";
import { cn } from "@/lib/utils";

export function SoundToggle({ className }: { className?: string }) {
  const muted = useSoundMuted();

  useEffect(() => {
    loadSoundPreference(window.localStorage);
  }, []);

  const toggle = () => {
    setSoundMuted(!muted, window.localStorage);
    if (muted) playClick();
  };

  return (
    <Button
      variant="neon"
      size="icon"
      onClick={toggle}
      aria-pressed={!muted}
      aria-label={muted ? "Ativar som" : "Desativar som"}
      title={muted ? "Ativar som" : "Desativar som"}
      className={cn("rounded-full", muted && "text-muted-foreground", className)}
    >
      {muted ? <VolumeX /> : <Volume2 />}
    </Button>
  );
}
