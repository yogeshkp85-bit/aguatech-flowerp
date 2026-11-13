import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, Cpu, X } from 'lucide-react';
import { Product } from '../types';
import { parseProductCatalogMeta } from '../utils/quotationPresets';

interface ProductModelSelectorProps {
  products: Product[];
  selectedProductId?: string;
  modelCode?: string;
  onSelectProduct: (product: Product) => void;
  placeholder?: string;
  className?: string;
  includeDeactivated?: boolean;
}

const CATEGORY_TABS = [
  { key: 'ALL', label: 'All Models' },
  { key: 'PALLET_TRUCKS', label: 'Pallet Trucks & BOPT' },
  { key: 'SCISSOR_LIFTS', label: 'Scissor Tables' },
  { key: 'STACKERS', label: 'Stackers' },
  { key: 'AERIAL_WORK_PLATFORMS', label: 'Dingli / AWP' },
  { key: 'GOODS_LIFTS', label: 'Goods Lifts' },
  { key: 'DOCK_DRUM_CRANE', label: 'Dock / Drum / Cranes' }
];

const BRAND_COLORS: Record<string, string> = {
  AEPL: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  STAKON: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  DINGLI: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  VANJAX: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  LIUGONG: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  ACE: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  INDEF: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  KITO: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
};

export const ProductModelSelector: React.FC<ProductModelSelectorProps> = ({
  products,
  selectedProductId,
  modelCode,
  onSelectProduct,
  placeholder = 'Search Model No. / ERP Code (e.g. AHPT 2.5, AEPL-E-0016, STK-E-0014, FE-1545, S1212AC+, Vanjax)...',
  className = '',
  includeDeactivated = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [showDeactivated, setShowDeactivated] = useState<boolean>(includeDeactivated);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedProduct = useMemo(() => {
    if (selectedProductId) {
      const byId = products.find(p => p.id === selectedProductId);
      if (byId) return byId;
    }
    if (modelCode) {
      const norm = modelCode.trim().toLowerCase();
      return (
        products.find(p => p.itemCode.trim().toLowerCase() === norm) ||
        products.find(p => (parseProductCatalogMeta(p.specsJson).erpCode || '').trim().toLowerCase() === norm)
      );
    }
    return undefined;
  }, [products, selectedProductId, modelCode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProducts = useMemo(() => {
    const cleanQ = query
      .toLowerCase()
      .replace(/\bsiccor\b/g, 'scissor')
      .replace(/\bscicor\b/g, 'scissor')
      .replace(/\bleveller\b/g, 'leveler')
      .replace(/\belectrical\b/g, 'electric')
      .trim();

    const tokens = cleanQ.split(/\s+/).filter(Boolean);

    const catFiltered = products.filter(p => {
      // Filter out deactivated / legacy products unless legacy toggle is ON or product is currently selected
      if (!showDeactivated && p.isActive === false) {
        const isSelectedOrMatched =
          (selectedProductId && p.id === selectedProductId) ||
          (modelCode && (p.itemCode.trim().toLowerCase() === modelCode.trim().toLowerCase() || (parseProductCatalogMeta(p.specsJson).erpCode || '').trim().toLowerCase() === modelCode.trim().toLowerCase()));
        if (!isSelectedOrMatched) return false;
      }

      if (activeCategory === 'ALL') return true;
      if (activeCategory === 'PALLET_TRUCKS') {
        return ['PALLET_TRUCKS', 'TOW_TRUCKS'].includes(p.category);
      }
      if (activeCategory === 'DOCK_DRUM_CRANE') {
        return ['DOCK_EQUIPMENT', 'DRUM_HANDLING', 'CRANES', 'HOISTS', 'AUTOMOTIVE_LIFTS', 'REACH_TRUCKS', 'FORKLIFTS', 'HYDRAULIC_LIFTS'].includes(p.category);
      }
      if (activeCategory === 'STACKERS') {
        return ['STACKERS', 'REACH_TRUCKS', 'FORKLIFTS', 'MATERIAL_HANDLING'].includes(p.category);
      }
      if (activeCategory === 'SCISSOR_LIFTS') {
        return ['SCISSOR_LIFTS', 'HYDRAULIC_LIFTS'].includes(p.category);
      }
      return p.category === activeCategory;
    });

    const scored = catFiltered
      .map(p => {
        const meta = parseProductCatalogMeta(p.specsJson);
        const codeLower = (p.itemCode || '').toLowerCase();
        const codeCompact = codeLower.replace(/[\s\-_]+/g, '');
        const erpLower = (meta.erpCode || '').toLowerCase();
        const erpCompact = erpLower.replace(/[\s\-_]+/g, '');
        const nameLower = (p.name || '').toLowerCase();
        const haystack = [
          codeLower,
          codeCompact,
          erpLower,
          erpCompact,
          nameLower,
          (p.category || '').toLowerCase().replace(/_/g, ' '),
          (p.hsnCode || '').toLowerCase(),
          (meta.brand || '').toLowerCase(),
          (meta.loadCapacity || '').toLowerCase(),
          (meta.liftHeight || '').toLowerCase(),
          (meta.searchAliases || '').toLowerCase(),
          (p.description || '').toLowerCase()
        ].join(' ');

        if (tokens.length === 0) {
          return { p, meta, score: 1 };
        }

        const qCompact = cleanQ.replace(/[\s\-_]+/g, '');
        const matchesAllTokens = tokens.every(tok => {
          const tokCompact = tok.replace(/[\s\-_]+/g, '');
          return (
            haystack.includes(tok) ||
            (tokCompact.length > 0 && (codeCompact.includes(tokCompact) || erpCompact.includes(tokCompact)))
          );
        });
        if (!matchesAllTokens) return null;

        let score = 10;
        if (codeLower === cleanQ || codeCompact === qCompact) score = 1000;
        else if (erpLower && (erpLower === cleanQ || erpCompact === qCompact)) score = 900;
        else if (codeLower.startsWith(cleanQ) || codeCompact.startsWith(qCompact)) score = 600;
        else if (erpLower && (erpLower.startsWith(cleanQ) || erpCompact.startsWith(qCompact))) score = 500;
        else if (codeLower.includes(cleanQ) || codeCompact.includes(qCompact) || (erpLower && (erpLower.includes(cleanQ) || erpCompact.includes(qCompact)))) score = 400;
        else if (nameLower.includes(cleanQ)) score = 200;

        return { p, meta, score };
      })
      .filter(Boolean) as Array<{ p: Product; meta: ReturnType<typeof parseProductCatalogMeta>; score: number }>;

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.p.itemCode.localeCompare(b.p.itemCode);
    });

    return scored;
  }, [products, query, activeCategory]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, activeCategory, isOpen]);

  const handleSelect = (prod: Product) => {
    onSelectProduct(prod);
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx(prev => Math.min(prev + 1, Math.max(0, filteredProducts.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredProducts[highlightIdx];
      if (target) handleSelect(target.p);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-purple-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedProduct
                ? `Selected: [${selectedProduct.itemCode}] ${selectedProduct.name} — type to switch model...`
                : placeholder
            }
            className="w-full pl-8 pr-16 py-1.5 rounded-lg bg-slate-950 border border-purple-500/40 focus:border-purple-400 text-xs text-white placeholder-slate-400 focus:outline-none transition-colors"
          />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="p-0.5 text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(o => !o)}
              className="px-1.5 py-0.5 rounded bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 text-[10px] font-semibold flex items-center gap-0.5 border border-purple-500/30"
              title="Browse all catalog models"
            >
              <span>{filteredProducts.length}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {(selectedProduct || modelCode) && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/40 text-[11px]">
            <Cpu className="w-3 h-3 text-purple-400" />
            <span className="font-mono font-bold text-purple-300">
              {selectedProduct?.itemCode || modelCode}
            </span>
          </div>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-[70] bg-slate-950 border border-purple-500/40 rounded-xl shadow-2xl overflow-hidden">
          {/* Quick Category Pills & Legacy Fleet Toggle */}
          <div className="flex items-center justify-between gap-1 p-2 bg-slate-900/95 border-b border-slate-800 overflow-x-auto">
            <div className="flex items-center gap-1">
              {CATEGORY_TABS.map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveCategory(tab.key)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    activeCategory === tab.key
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowDeactivated(!showDeactivated)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap transition-colors shrink-0 ml-2 ${
                showDeactivated
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="Show or hide legacy / deactivated equipment fleet"
            >
              {showDeactivated ? '📦 Legacy Fleet (Visible)' : '🟢 Active Catalog'}
            </button>
          </div>

          {/* Results List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/70">
            {filteredProducts.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                No catalog model matching "<span className="text-white font-semibold">{query}</span>".
                <div className="text-[11px] text-slate-500 mt-1">
                  You can still type custom equipment details directly below — specs auto-match automatically.
                </div>
              </div>
            ) : (
              filteredProducts.map(({ p, meta }, idx) => {
                const isSelected = selectedProduct?.id === p.id;
                const isHighlighted = idx === highlightIdx;
                const brand = (meta.brand || 'AEPL').toUpperCase();
                const brandBadge = BRAND_COLORS[brand] || BRAND_COLORS.AEPL;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelect(p)}
                    className={`w-full text-left px-3 py-2.5 flex items-start justify-between gap-3 transition-colors ${
                      isHighlighted
                        ? 'bg-purple-600/20'
                        : isSelected
                          ? 'bg-blue-600/15'
                          : 'hover:bg-slate-900'
                    } ${p.isActive === false ? 'opacity-85' : ''}`}
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-purple-300 border border-purple-500/30 font-mono font-bold text-[11px]">
                          {p.itemCode}
                        </span>
                        {p.isActive === false && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold text-[9px]">
                            LEGACY FLEET
                          </span>
                        )}
                        {meta.erpCode && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 font-mono text-[10px]">
                            {meta.erpCode}
                          </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase ${brandBadge}`}>
                          {brand}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {p.name}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {[meta.loadCapacity, meta.liftHeight, meta.dimensions].filter(Boolean).join(' • ') ||
                          (p.description || '').split('\n')[0]?.replace(/^•\s*/, '')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        ₹{(p.basePrice || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        HSN: {p.hsnCode || '84279000'}
                      </div>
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
