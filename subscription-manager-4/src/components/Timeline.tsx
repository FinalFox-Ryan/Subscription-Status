import React, { useMemo } from 'react';
import { Subscription, BillingCycle } from '../types';
import { differenceInDays, format, addMonths, isValid } from 'date-fns';
import { getPositionPercentage, getWidthPercentage, formatMoney, cn } from '../utils';
import { Bot, Zap, Music, Film, ShoppingCart, Cloud, Code, Activity, Trash2, GripVertical } from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';

interface TimelineProps {
  subscriptions: Subscription[];
  start: Date;
  end: Date;
  futureOpacity: number;
  onDelete: (id: string) => void;
  onReorder: (newOrder: Subscription[]) => void;
}

const getIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('netflix') || n.includes('youtube') || n.includes('disney')) return <Film size={14} />;
  if (n.includes('spotify') || n.includes('music')) return <Music size={14} />;
  if (n.includes('aws') || n.includes('cloud')) return <Cloud size={14} />;
  if (n.includes('gpt') || n.includes('ai') || n.includes('midjourney')) return <Bot size={14} />;
  if (n.includes('gym')) return <Activity size={14} />;
  if (n.includes('coupang') || n.includes('amazon')) return <ShoppingCart size={14} />;
  if (n.includes('git') || n.includes('code')) return <Code size={14} />;
  return <Zap size={14} />;
};

interface TimelineItemProps {
  sub: Subscription;
  start: Date;
  end: Date;
  totalDays: number;
  futureOpacity: number;
  onDelete: (id: string) => void;
}

const TimelineItem: React.FC<TimelineItemProps> = ({ sub, start, end, totalDays, futureOpacity, onDelete }) => {
  const dragControls = useDragControls();

  // Logic for Bar Rendering
  let nextRenewal = new Date(sub.startDate);
  const today = new Date();
  
  // Safe loop for next renewal
  if (isValid(sub.startDate) && sub.startDate <= today) {
     let loop = 0;
     while (nextRenewal <= today && loop < 1000) {
        nextRenewal = sub.cycle === BillingCycle.MONTHLY ? addMonths(nextRenewal, 1) : addMonths(nextRenewal, 12);
        loop++;
     }
  } else if (isValid(sub.startDate)) {
     nextRenewal = sub.cycle === BillingCycle.MONTHLY ? addMonths(sub.startDate, 1) : addMonths(sub.startDate, 12);
  }

  // Determine visual end date
  let visualEndDate = sub.endDate;
  if (sub.autoRenew) {
     visualEndDate = end; // Extend to end of view
  } else if (!sub.endDate) {
     visualEndDate = nextRenewal > end ? end : nextRenewal;
  }

  const left = getPositionPercentage(sub.startDate, start, totalDays);
  const totalWidth = getWidthPercentage(sub.startDate, visualEndDate, start, end, totalDays);
  
  // Split point logic
  const solidEndDate = sub.endDate ? sub.endDate : nextRenewal;
  const solidEndPct = getPositionPercentage(solidEndDate, start, totalDays);
  
  // Render Logic
  const barEndPct = left + totalWidth;
  const splitPct = Math.min(solidEndPct, barEndPct);
  
  const hasActive = splitPct > left;
  const hasFuture = sub.autoRenew && (barEndPct > splitPct);

  return (
    <Reorder.Item value={sub} dragListener={false} dragControls={dragControls} className="relative group">
      <div className="flex h-12 border-b border-border bg-surface hover:bg-zinc-800 transition-colors items-center select-none relative z-10 hover:z-20">
        
        {/* Sidebar */}
        <div className="w-64 shrink-0 sticky left-0 z-30 bg-surface group-hover:bg-zinc-800 border-r border-border flex items-center px-4 h-full shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)] transition-colors">
          <div 
             className="mr-3 cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity"
             onPointerDown={(e) => dragControls.start(e)}
          >
            <GripVertical size={16} />
          </div>
          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-black/40 border border-zinc-700 mr-3" style={{ color: sub.color, borderColor: sub.color }}>
             {getIcon(sub.name)}
          </div>
          <div className="flex-1 truncate font-medium text-sm text-zinc-300 group-hover:text-white">
            {sub.name}
          </div>
          <button 
            className="p-1.5 text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => { e.stopPropagation(); onDelete(sub.id); }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Bar Area */}
        <div className="flex-1 relative h-full">
           {/* Active Bar */}
           {hasActive && (
              <div 
                className="absolute top-1/2 -translate-y-1/2 h-5 rounded-md shadow-lg"
                style={{
                  left: `${left}%`,
                  width: `${splitPct - left}%`,
                  backgroundColor: sub.color,
                  borderTopRightRadius: hasFuture ? 0 : 4,
                  borderBottomRightRadius: hasFuture ? 0 : 4,
                  zIndex: 20
                }}
              />
           )}
           {/* Future Bar */}
           {hasFuture && (
              <div 
                className="absolute top-1/2 -translate-y-1/2 h-5 rounded-r-md"
                style={{
                  left: `${splitPct}%`,
                  width: `${barEndPct - splitPct}%`,
                  backgroundColor: sub.color,
                  opacity: futureOpacity,
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0,
                  zIndex: 10,
                  backgroundImage: 'linear-gradient(45deg,rgba(255,255,255,.1) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.1) 75%,transparent 75%,transparent)',
                  backgroundSize: '8px 8px'
                }}
              />
           )}
        </div>

        {/* Costs */}
        <div className="w-24 shrink-0 border-l border-border flex items-center justify-end px-4 text-sm font-medium text-zinc-400">
           {formatMoney(sub.amount)}
        </div>
      </div>
    </Reorder.Item>
  );
};

export const Timeline: React.FC<TimelineProps> = ({ subscriptions, start, end, futureOpacity, onDelete, onReorder }) => {
  const totalDays = differenceInDays(end, start);
  const months = useMemo(() => {
    const ms = [];
    let curr = start;
    while (curr <= end) {
      ms.push(curr);
      curr = addMonths(curr, 1);
    }
    return ms;
  }, [start, end]);

  return (
    <div className="flex flex-col h-full bg-surface rounded-xl border border-border shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex h-12 border-b border-border bg-surface/90 backdrop-blur sticky top-0 z-40">
        <div className="w-64 shrink-0 border-r border-border flex items-center px-6 font-bold text-xs text-zinc-500 tracking-wider">SERVICE</div>
        <div className="flex-1 flex relative overflow-hidden">
           {months.map((m, i) => (
             <div key={i} className="flex-1 border-r border-border/50 flex items-center justify-center text-xs font-medium text-zinc-500">
               {format(m, 'MMM')}
             </div>
           ))}
           {/* Today Line */}
           <div 
             className="absolute top-0 bottom-0 border-l border-dashed border-primary z-50 pointer-events-none"
             style={{ left: `${getPositionPercentage(new Date(), start, totalDays)}%` }}
           >
             <div className="absolute -top-0 -left-6 bg-primary text-white text-[9px] px-1 rounded font-bold">TODAY</div>
           </div>
        </div>
        <div className="w-24 shrink-0 border-l border-border flex items-center justify-end px-4 font-bold text-xs text-zinc-500 tracking-wider">COST</div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#09090b]">
        <Reorder.Group axis="y" values={subscriptions} onReorder={onReorder} className="min-h-full">
           {subscriptions.map(sub => (
             sub.type === 'category' ? (
               <Reorder.Item key={sub.id} value={sub} className="h-8 bg-surface/50 flex items-center px-4 border-b border-border group">
                  <div className="mr-3 cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 opacity-0 group-hover:opacity-100" onPointerDown={(e) => useDragControls().start(e)}>
                     <GripVertical size={14} />
                  </div>
                  <div className="h-px bg-zinc-700 flex-1 relative">
                     <span className="absolute left-0 top-1/2 -translate-y-1/2 bg-surface px-2 text-xs text-zinc-500 font-bold uppercase">{sub.name}</span>
                     <button onClick={() => onDelete(sub.id)} className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-zinc-600 hover:text-red-500"><Trash2 size={12}/></button>
                  </div>
               </Reorder.Item>
             ) : (
               <TimelineItem 
                 key={sub.id} 
                 sub={sub} 
                 start={start} 
                 end={end} 
                 totalDays={totalDays} 
                 futureOpacity={futureOpacity}
                 onDelete={onDelete}
               />
             )
           ))}
        </Reorder.Group>
      </div>
    </div>
  );
};