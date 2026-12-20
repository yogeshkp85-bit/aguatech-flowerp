import React, { useMemo, useState, useEffect } from 'react';
import { X, Search, Check, Sparkles, History, Plus } from 'lucide-react';
import { Product } from '../types';
import {
  OldSystemSpecRecord,
  OldSystemMatchResult,
  matchOldSystemSpecsForItem
} from '../utils/oldSystemMatcher';

interface OldSystemSpecModalProps {
  isOpen: boolean;
  onClose: () => void;
  oldSpecs: OldSystemSpecRecord[];
  itemIndex: number;
  modelCode?: string;
  product?: Product;
  currentDescription?: string;
  currentScope?: string;
  isFirstItem: boolean;
  onApplySpec: (opts: {
    record: OldSystemSpecRecord;
    mode: 'REPLACE' | 'APPEND';
    syncFormat2Table: boolean;
  }) => void;
}

const FAMILY_FILTERS = [
  { key: 'ALL', label: 'All Equipment' },
  { key: 'PALLET', label: 'Pallet Trucks & BOPT' },
  { key: 'STACKER', label: 'Stackers & Reach' },
  { key: 'SCISSOR', label: 'Scissor Tables & AWPs' },
  { key: 'GOODS_DOCK', label: 'Goods Lifts & Dock' },
  { key: 'DRUM_CRANE', label: 'Drum, Cranes & Tow' }
];

export const OldSystemSpecModal: React.FC<OldSystemSpecModalProps> = ({
  isOpen,
  onClose,
  oldSpecs,
  itemIndex,
  modelCode,
  product,
  currentDescription,
  currentScope,
  isFirstItem,
  onApplySpec
}) => {
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'BEST_MATCHES' | 'COMPLETE_ALL' | 'EVERY_RECORD'>('BEST_MATCHES');
  const [familyFilter, setFamilyFilter] = useState('ALL');
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [syncFormat2Table, setSyncFormat2Table] = useState(true);

  const rankedMatches = useMemo(
    () =>
      matchOldSystemSpecsForItem(oldSpecs, {
        product,
        modelCode,
        description: currentDescription,
        technicalScope: currentScope
      }),
    [oldSpecs, product, modelCode, currentDescription, currentScope]
  );

  // Switch cleanly when opening modal
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setFamilyFilter('ALL');
    if (rankedMatches.length > 0) {
      setViewMode('BEST_MATCHES');
      setSelectedCode(rankedMatches[0].record.oldCode);
    } else {
      setViewMode('COMPLETE_ALL');
      const firstComplete = oldSpecs.find((s) => s.hasRealSpecs) || oldSpecs[0];
      setSelectedCode(firstComplete?.oldCode || '');
    }
  }, [isOpen, itemIndex, rankedMatches, oldSpecs]);

  const displayedList = useMemo<OldSystemMatchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    let base: OldSystemMatchResult[];
    if (viewMode === 'BEST_MATCHES' && !q) {
      base = rankedMatches;
    } else {
      const matchMap = new Map(rankedMatches.map((m) => [m.record.oldCode, m]));
      base = oldSpecs
        .filter((rec) => (viewMode === 'COMPLETE_ALL' || (viewMode === 'BEST_MATCHES' && q)) ? rec.hasRealSpecs || Boolean(q) : true)
        .map((rec) => {
          const matched = matchMap.get(rec.oldCode);
          return (
            matched || {
              record: rec,
              tier: 'CATALOG_BROWSE' as const,
              score: rec.hasRealSpecs ? 50 : 0,
              reason: [rec.oldItemName, rec.capacity, rec.liftHeight, rec.make].filter(Boolean).join(' • ')
            }
          );
        });
    }

    const byFamily = base.filter(({ record }) => {
      if (familyFilter === 'ALL') return true;
      const f = record.equipmentFamily;
      if (familyFilter === 'PALLET') return f.includes('PALLET') || f.includes('REEL');
      if (familyFilter === 'STACKER') return f.includes('STACKER');
      if (familyFilter === 'SCISSOR') return f.includes('SCISSOR') || f.includes('AERIAL') || f.includes('ORDER');
      if (familyFilter === 'GOODS_DOCK') return f.includes('GOODS') || f.includes('DOCK');
      if (familyFilter === 'DRUM_CRANE') return f.includes('DRUM') || f.includes('CRANE') || f.includes('TOW');
      return true;
    });

    const filtered = tokens.length === 0
      ? byFamily
      : byFamily.filter(({ record }) => {
        const hay = `${record.oldCode} ${record.oldItemName} ${record.rawDescription} ${record.capacity} ${record.liftHeight} ${record.make}`.toLowerCase();
        return tokens.every((tok) => hay.includes(tok));
      });

    if (q) {
      filtered.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.record.hasRealSpecs !== b.record.hasRealSpecs) return a.record.hasRealSpecs ? -1 : 1;
        return a.record.oldCode.localeCompare(b.record.oldCode);
      });
    }

    return filtered;
  }, [oldSpecs, rankedMatches, query, viewMode, familyFilter]);

  const activeSelection = useMemo(() => {
    return (
      displayedList.find((m) => m.record.oldCode === selectedCode) ||
      displayedList[0] ||
      null
    );
  }, [displayedList, selectedCode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <History className="w-3 h-3" />
                <span>Old System Description Matcher</span>
              </span>
              {modelCode && (
                <span className="px-2 py-0.5 rounded bg-slate-800 text-purple-300 font-mono text-[10px] font-bold border border-purple-500/30">
                  Item #{itemIndex + 1}: {modelCode}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-white mt-1.5">
              Select Matching Old System Description — {currentDescription || product?.name || 'Quotation Item'}
            </h3>
            <p className="text-xs text-slate-400">
              Automatically ranked by ERP Code, Model No., Equipment Type, Capacity &amp; Lift Height — or search any Old System spec directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-900 border border-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-5 py-3 bg-slate-900/90 border-b border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Old ERP Code (AEPL-E-0016, STK-E-0014), capacity (2500 kg), lift (4500 mm), make (STAKON)..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-xs text-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 text-[11px] gap-1">
              <button
                type="button"
                onClick={() => setViewMode('BEST_MATCHES')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${viewMode === 'BEST_MATCHES' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
              >
                Best Matches ({rankedMatches.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('COMPLETE_ALL')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${viewMode === 'COMPLETE_ALL' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
              >
                Complete Old Specs ({oldSpecs.filter((s) => s.hasRealSpecs).length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('EVERY_RECORD')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${viewMode === 'EVERY_RECORD' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
              >
                All ({oldSpecs.length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FAMILY_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFamilyFilter(f.key)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${familyFilter === f.key
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Pane Picker & Live Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: Ranked Old System Matches */}
          <div className="md:col-span-5 border-r border-slate-800 overflow-y-auto divide-y divide-slate-800/80 bg-slate-950/50">
            {displayedList.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  No Old System spec matched your current filter.
                </p>
                {viewMode === 'BEST_MATCHES' && (
                  <button
                    type="button"
                    onClick={() => setViewMode('COMPLETE_ALL')}
                    className="px-3 py-1.5 rounded-lg bg-amber-600/20 text-amber-300 border border-amber-500/40 text-xs font-bold"
                  >
                    Browse All Complete Old System Specs
                  </button>
                )}
              </div>
            ) : (
              displayedList.map((m) => {
                const isSelected = activeSelection?.record.oldCode === m.record.oldCode;
                const tierBadge =
                  m.tier === 'EXACT_ERP'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : m.tier === 'CODE_MATCH'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : m.tier === 'SIMILAR_SPEC'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700';
                const tierLabel =
                  m.tier === 'EXACT_ERP'
                    ? 'EXACT ERP MATCH'
                    : m.tier === 'CODE_MATCH'
                      ? 'CODE MATCH'
                      : m.tier === 'SIMILAR_SPEC'
                        ? 'SIMILAR MATCH'
                        : 'OLD CATALOG';

                return (
                  <button
                    key={m.record.oldCode}
                    type="button"
                    onClick={() => setSelectedCode(m.record.oldCode)}
                    className={`w-full text-left p-3 transition-colors space-y-1 ${isSelected ? 'bg-amber-500/15 border-l-4 border-l-amber-400' : 'hover:bg-slate-900'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-amber-300">
                        {m.record.oldCode}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${tierBadge}`}>
                        {tierLabel}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white truncate">
                      {m.record.oldItemName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {[m.record.capacity, m.record.liftHeight, m.record.make].filter(Boolean).join(' • ') || m.reason}
                    </div>
                    {!m.record.hasRealSpecs && (
                      <div className="text-[10px] text-rose-400 font-semibold">
                        Template only (no filled parameters in old system)
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Detailed Preview & Actions */}
          <div className="md:col-span-7 flex flex-col min-h-0 bg-slate-900 p-4 space-y-3 overflow-y-auto">
            {activeSelection ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold">
                        {activeSelection.record.oldCode}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {activeSelection.record.oldItemName}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Match Reason: <span className="text-cyan-300 font-semibold">{activeSelection.reason}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 font-mono block">
                      {activeSelection.record.specRows.length} spec parameters
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Exact Old System Description (Will Appear in Quotation)
                  </label>
                  <pre className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-emerald-200 font-mono whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                    {activeSelection.record.formattedDescription}
                  </pre>
                </div>

                {isFirstItem && activeSelection.record.specRows.length > 0 && (
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
                    <input
                      type="checkbox"
                      checked={syncFormat2Table}
                      onChange={(e) => setSyncFormat2Table(e.target.checked)}
                      className="w-4 h-4 accent-amber-500"
                    />
                    <span>
                      Also sync these {activeSelection.record.specRows.length} Old System parameters into Detailed Specs Table (Format 2)
                    </span>
                  </label>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplySpec({
                        record: activeSelection.record,
                        mode: 'APPEND',
                        syncFormat2Table: false
                      });
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Append Below Current</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplySpec({
                        record: activeSelection.record,
                        mode: 'REPLACE',
                        syncFormat2Table: isFirstItem && syncFormat2Table
                      });
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-amber-950/40"
                  >
                    <Check className="w-4 h-4" />
                    <span>Use This Old System Description</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs gap-2">
                <Sparkles className="w-6 h-6 text-slate-600" />
                <span>Select any Old System item on the left to preview its exact description.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

