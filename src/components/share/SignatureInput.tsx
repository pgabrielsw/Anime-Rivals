import { PenLine } from "lucide-react";

import { Input } from "@/components/ui/input";
import { SIGNATURE_MAX } from "@/lib/share";

export function SignatureInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 font-hud text-[10px] uppercase tracking-widest text-muted-foreground">
        <PenLine className="h-3 w-3" /> Sua assinatura no card
      </span>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={SIGNATURE_MAX}
        placeholder="Ex.: @seunick"
        className="glass"
      />
    </label>
  );
}
