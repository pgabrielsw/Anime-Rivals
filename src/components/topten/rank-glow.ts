/** Neon color for a position number: gold for 1º, cyan/pink for the podium, purple after. */
export function rankGlow(position: number, filled: boolean) {
  if (position === 1) return "glow-text-gold";
  if (!filled) return "glow-text-dim";
  if (position === 2) return "glow-text-cyan";
  if (position === 3) return "glow-text-pink";
  return "glow-text-purple";
}
