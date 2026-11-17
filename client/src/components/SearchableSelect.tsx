import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  code?: string;
  badge?: string;
  badgeColor?: 'blue' | 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose' | 'slate';
  meta?: string;
  keywords?: string;
  group?: string;
}

export interface SearchableSelectProps {
  options: SearchableOption[];
  value?: string;
  onChange: (value: string, option?: SearchableOption) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  accentColor?: 'blue' | 'cyan' | 'purple' | 'emerald' | 'amber' | 'slate';
  size?: 'sm' | 'md';
  actionMode?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  className?: string;
  disabled?: boolean;
  maxVisible?: number;
}

const ACCENT_RING: Record<string, string> = {
  blue: 'border-blue-500/50 focus-within:border-blue-400 hover:border-blue-400/70',
  cyan: 'border-cyan-500/50 focus-within:border-cyan-400 hover:border-cyan-400/70',
  purple: 'border-purple-500/50 focus-within:border-purple-400 hover:border-purple-400/70',
  emerald: 'border-emerald-500/50 focus-within:border-emerald-400 hover:border-emerald-400/70',
  amber: 'border-amber-500/50 focus-within:border-amber-400 hover:border-amber-400/70',
  slate: 'border-slate-700 focus-within:border-blue-500 hover:border-slate-500'
};

const BADGE_CLASSES: Record<string, string> = {
  blue: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  cyan: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  purple: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  slate: 'bg-slate-700/60 text-slate-300 border-slate-600'
};

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value = '',
  onChange,
  placeholder = 'Search & select...',
  searchPlaceholder = 'Type to search by name, code, phone, specs...',
  emptyText = 'No matching records found',
  accentColor = 'slate',
  size = 'md',
  actionMode = false,
  allowClear = false,
  clearLabel = 'Clear selection',
  className = '',
  disabled = false,
  maxVisible = 80
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(() => {
    if (actionMode || !value) return undefined;
    return options.find((o) => o.value === value);
  }, [options, value, actionMode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlightIdx(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 10);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, maxVisible);
    const tokens = q.split(/\s+/).filter(Boolean);

    const matched: Array<{ opt: SearchableOption; score: number }> = [];
    for (const opt of options) {
      const haystack = [
        opt.code || '',
        opt.label || '',
        opt.sublabel || '',
        opt.badge || '',
        opt.meta || '',
        opt.group || '',
        opt.keywords || ''
      ]
        .join(' ')
        .toLowerCase();

      if (tokens.every((t) => haystack.includes(t))) {
        let score = 0;
        const labelLower = (opt.label || '').toLowerCase();
        const codeLower = (opt.code || '').toLowerCase();
        if (codeLower === q || labelLower === q) score += 100;
        else if (codeLower.startsWith(q) || labelLower.startsWith(q)) score += 50;
        else if (codeLower.includes(q)) score += 30;
        else if (labelLower.includes(q)) score += 20;
        matched.push({ opt, score });
      }
    }

    matched.sort((a, b) => b.score - a.score);
    return matched.slice(0, maxVisible).map((m) => m.opt);
  }, [options, query, maxVisible]);

  const handleSelect = (opt: SearchableOption) => {
    onChange(opt.value, opt);
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((prev) => Math.min(prev + 1, Math.max(0, filteredOptions.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightIdx]) {
        handleSelect(filteredOptions[highlightIdx]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const triggerPadding = size === 'sm' ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs';
  const accentClass = ACCENT_RING[accentColor] || ACCENT_RING.slate;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full bg-slate-900 border rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${triggerPadding} ${accentClass} ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {selectedOption ? (
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {selectedOption.code && (
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 shrink-0">
                  {selectedOption.code}
                </span>
              )}
              <span className="text-white font-semibold truncate">{selectedOption.label}</span>
              {selectedOption.meta && (
                <span className="text-[10px] text-slate-400 font-mono truncate hidden sm:inline">
                  ({selectedOption.meta})
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {allowClear && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              title={clearLabel}
              onClick={(e) => {
                e.stopPropagation();
                onChange('', undefined);
              }}
              className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
            {options.length}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {/* Searchable Dropdown Panel */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 bg-[#0b1324] border border-slate-700 rounded-xl shadow-2xl shadow-black/80 z-[80] overflow-hidden min-w-[280px]">
          {/* Sticky Live Search Input */}
          <div className="p-2 border-b border-slate-800 bg-slate-900/95 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightIdx(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                className="p-0.5 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            <span className="text-[10px] font-mono text-slate-400 shrink-0 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
              {filteredOptions.length}/{options.length}
            </span>
          </div>

          {/* Options List */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
            {allowClear && !actionMode && value && !query && (
              <button
                type="button"
                onClick={() => {
                  onChange('', undefined);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-[11px] text-rose-300 hover:bg-rose-950/30 flex items-center gap-1.5 font-semibold"
              >
                <X className="w-3 h-3" />
                <span>{clearLabel}</span>
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                {emptyText}
                {query ? ` for "${query}"` : ''}.
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = !actionMode && opt.value === value;
                const isHighlighted = idx === highlightIdx;
                const badgeCls = BADGE_CLASSES[opt.badgeColor || 'slate'] || BADGE_CLASSES.slate;

                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-3 py-2 flex items-start justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-600/20 text-white'
                        : isHighlighted
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {opt.code && (
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 shrink-0">
                            {opt.code}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-white truncate">
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${badgeCls}`}>
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.sublabel && (
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      {opt.meta && (
                        <span className="text-[10.5px] font-mono text-emerald-400 font-semibold whitespace-nowrap">
                          {opt.meta}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

