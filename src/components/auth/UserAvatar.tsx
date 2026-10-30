import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : name.slice(0, 2);
  return letters.toUpperCase();
}

/** Round avatar with a neon ring; falls back to the name's initials. */
export function UserAvatar({
  name,
  url,
  className,
}: {
  name: string;
  url: string | null;
  className?: string | undefined;
}) {
  return (
    <Avatar className={cn("h-9 w-9 ring-2 ring-primary/70 shadow-neon", className)}>
      {url && <AvatarImage src={url} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className="bg-neon font-hud text-xs font-black text-primary-foreground">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
