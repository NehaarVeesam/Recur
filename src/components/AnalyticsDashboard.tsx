import React, { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { cn } from '../utils/cn';
import { DIFFICULTY_COLORS } from '../utils/themeColors';

export const AnalyticsDashboard: React.FC = () => {
  const { problems } = useData();

  const stats = useMemo(() => {
    let easy = 0, medium = 0, hard = 0;
    const tagsCount: Record<string, number> = {};

    problems.forEach(p => {
      if (p.difficulty === 'Easy') easy++;
      if (p.difficulty === 'Medium') medium++;
      if (p.difficulty === 'Hard') hard++;

      p.tags.forEach(t => {
        tagsCount[t] = (tagsCount[t] || 0) + 1;
      });
    });

    const topTags = Object.entries(tagsCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return { total: problems.length, easy, medium, hard, topTags };
  }, [problems]);

  return (
    <div className="p-4 sm:p-6 md:p-8 animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-7xl mx-auto w-full">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white">Analytics Dashboard</h2>
        <p className="text-slate-400 mt-1">Track your DSA progress and insights over time.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white/5 border border-white/5 rounded-xl p-5">
           <p className="text-[10px] tracking-wider uppercase text-slate-500 font-bold mb-1">Total Solved</p>
           <p className="text-4xl font-mono text-white">{stats.total}</p>
        </div>
        <div className={cn('bg-white/5 border border-t-2 border-white/5 rounded-xl p-5', DIFFICULTY_COLORS.Easy.borderTop)}>
           <p className="text-[10px] tracking-wider uppercase text-slate-500 font-bold mb-1">Easy</p>
           <p className={cn('text-4xl font-mono', DIFFICULTY_COLORS.Easy.text)}>{stats.easy}</p>
        </div>
        <div className={cn('bg-white/5 border border-t-2 border-white/5 rounded-xl p-5', DIFFICULTY_COLORS.Medium.borderTop)}>
           <p className="text-[10px] tracking-wider uppercase text-slate-500 font-bold mb-1">Medium</p>
           <p className={cn('text-4xl font-mono', DIFFICULTY_COLORS.Medium.text)}>{stats.medium}</p>
        </div>
        <div className={cn('bg-white/5 border border-t-2 border-white/5 rounded-xl p-5', DIFFICULTY_COLORS.Hard.borderTop)}>
           <p className="text-[10px] tracking-wider uppercase text-slate-500 font-bold mb-1">Hard</p>
           <p className={cn('text-4xl font-mono', DIFFICULTY_COLORS.Hard.text)}>{stats.hard}</p>
        </div>
      </div>

      <div className="bg-white/5 border border-white/5 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-widest">Top Practiced Topics</h3>
        <div className="space-y-3">
           {stats.topTags.map(([tag, count]) => (
             <div key={tag} className="flex items-center justify-between">
               <span className="text-sm text-slate-400">{tag}</span>
               <div className="flex items-center gap-2">
                 <div className="h-1.5 w-32 bg-black/50 rounded-full">
                   <div className="h-full bg-slate-500 rounded-full" style={{ width: `${(count/stats.topTags[0][1])*100}%`}}></div>
                 </div>
                 <span className="text-xs text-slate-500 font-mono w-4 text-right">{count}</span>
               </div>
             </div>
           ))}
           {stats.topTags.length === 0 && <p className="text-xs text-slate-600 italic">No topics logged yet</p>}
        </div>
      </div>
    </div>
  );
};
