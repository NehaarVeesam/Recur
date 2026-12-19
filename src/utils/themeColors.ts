/** Reserved exclusively for Easy / Medium / Hard difficulty. */
export const DIFFICULTY_COLORS = {
  Easy: {
    text: 'text-emerald-400',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    borderTop: 'border-t-emerald-500',
    bar: 'bg-emerald-500',
  },
  Medium: {
    text: 'text-amber-400',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    borderTop: 'border-t-amber-500',
    bar: 'bg-amber-500',
  },
  Hard: {
    text: 'text-rose-500',
    badge: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    borderTop: 'border-t-rose-500',
    bar: 'bg-rose-500',
  },
} as const;

export type Difficulty = keyof typeof DIFFICULTY_COLORS;

export function getDifficultyTextClass(difficulty: string): string {
  return DIFFICULTY_COLORS[difficulty as Difficulty]?.text ?? 'text-slate-500';
}

export function getDifficultyBadgeClass(difficulty: string): string {
  return DIFFICULTY_COLORS[difficulty as Difficulty]?.badge ?? 'bg-white/5 text-slate-400 border-white/10';
}

/** Tag count badges — excludes emerald, amber, and rose (reserved for difficulty). */
export const TAG_COUNT_PALETTE = [
  'text-indigo-300 bg-indigo-500/15 border-indigo-500/35',
  'text-violet-300 bg-violet-500/15 border-violet-500/35',
  'text-cyan-300 bg-cyan-500/15 border-cyan-500/35',
  'text-sky-300 bg-sky-500/15 border-sky-500/35',
  'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/35',
  'text-teal-300 bg-teal-500/15 border-teal-500/35',
  'text-purple-300 bg-purple-500/15 border-purple-500/35',
  'text-pink-300 bg-pink-500/15 border-pink-500/35',
] as const;

export function tagCountColorClass(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash) + tag.charCodeAt(i);
    hash |= 0;
  }
  return TAG_COUNT_PALETTE[Math.abs(hash) % TAG_COUNT_PALETTE.length];
}
