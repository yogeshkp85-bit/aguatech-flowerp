import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppTheme = 
  | 'banking'    // Corporate Banking (SAP & Institutional Blue)
  | 'fintech'    // Fintech Glacier (Stripe & Revolut Clean)
  | 'treasury'   // Swiss Wealth & Treasury (Emerald & Warm Ivory)
  | 'sandstone'  // Executive Ivory (Warm Financial Paper)
  | 'white'      // Executive White (Crisp Corporate Light)
  | 'bloomberg'  // Wall Street Terminal (Bloomberg Financial Dark)
  | 'navy'       // Midnight Navy (Original Deep Oceanic)
  | 'sky'        // Industrial Sky Blue (Steel Cyan & Ocean Blue)
  | 'charcoal'   // Obsidian Charcoal (Ultra-Dark Minimalist)
  | 'slate';     // Titanium Slate (Warm Matte Cool Gray)

export type FontSize = 'normal' | 'medium' | 'large' | 'xlarge';

export interface ThemeOption {
  id: AppTheme;
  name: string;
  category: 'Official Production (Light)' | 'Specialized Financial' | 'High-Contrast Dark';
  previewColor: string;
  bgPreviewColor: string;
  description: string;
  badge: string;
  recommended?: boolean;
}

export const THEME_OPTIONS: ThemeOption[] = [
  // --- OFFICIAL PRODUCTION & BANKING (LIGHT) ---
  {
    id: 'banking',
    name: 'Corporate Banking Blue',
    category: 'Official Production (Light)',
    previewColor: '#1e3a8a',
    bgPreviewColor: '#f1f5f9',
    description: 'SAP Fiori & Corporate Banking Blue with Crisp High-Contrast Light Workspace',
    badge: 'Banking',
    recommended: true
  },
  {
    id: 'fintech',
    name: 'Fintech Glacier',
    category: 'Official Production (Light)',
    previewColor: '#4f46e5',
    bgPreviewColor: '#f8fafc',
    description: 'Stripe & Revolut Modern Ice White with Indigo Accents',
    badge: 'Fintech'
  },
  {
    id: 'treasury',
    name: 'Swiss Wealth & Treasury',
    category: 'Official Production (Light)',
    previewColor: '#065f46',
    bgPreviewColor: '#f7f8f5',
    description: 'Private Banking Forest Emerald & Warm Executive Cashmere',
    badge: 'Treasury'
  },
  {
    id: 'sandstone',
    name: 'Executive Ivory Paper',
    category: 'Official Production (Light)',
    previewColor: '#b45309',
    bgPreviewColor: '#fbf9f4',
    description: 'Warm Anti-Glare Financial Paper for Extended 8h Production Shifts',
    badge: 'Auditing'
  },
  {
    id: 'white',
    name: 'Executive White',
    category: 'Official Production (Light)',
    previewColor: '#2563eb',
    bgPreviewColor: '#ffffff',
    description: 'Clean Minimalist Corporate Light Workspace',
    badge: 'Light'
  },

  // --- SPECIALIZED FINANCIAL TRADING (DARK) ---
  {
    id: 'bloomberg',
    name: 'Wall Street Terminal',
    category: 'Specialized Financial',
    previewColor: '#f59e0b',
    bgPreviewColor: '#0e1117',
    description: 'Bloomberg & FactSet Financial Data Terminal with Amber/Gold Highlights',
    badge: 'Terminal'
  },

  // --- ORIGINAL HIGH-CONTRAST DARK (PRESERVED) ---
  {
    id: 'navy',
    name: 'Midnight Navy',
    category: 'High-Contrast Dark',
    previewColor: '#0ea5e9',
    bgPreviewColor: '#071326',
    description: 'Original Deep Oceanic Industrial Dark Blue',
    badge: 'Original'
  },
  {
    id: 'sky',
    name: 'Industrial Sky Blue',
    category: 'High-Contrast Dark',
    previewColor: '#38bdf8',
    bgPreviewColor: '#092244',
    description: 'Vibrant Steel & Cyan Engineering Blue',
    badge: 'Steel'
  },
  {
    id: 'charcoal',
    name: 'Obsidian Charcoal',
    category: 'High-Contrast Dark',
    previewColor: '#94a3b8',
    bgPreviewColor: '#090d14',
    description: 'Ultra-Dark Minimalist High-Contrast',
    badge: 'Dark'
  },
  {
    id: 'slate',
    name: 'Titanium Slate',
    category: 'High-Contrast Dark',
    previewColor: '#64748b',
    bgPreviewColor: '#171f2c',
    description: 'Soft Matte Cool Gray for Reduced Eye Strain',
    badge: 'Matte'
  }
];

export const FONT_SIZE_CONFIG: Record<FontSize, { label: string; px: string; scale: string }> = {
  normal: { label: 'Compact', px: '15px', scale: '95%' },
  medium: { label: 'Medium (Readable)', px: '16.5px', scale: '105%' },
  large: { label: 'Large (Clear)', px: '17.5px', scale: '115%' },
  xlarge: { label: 'Extra Large', px: '18.5px', scale: '125%' }
};

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  cycleTheme: () => void;
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    if (typeof window !== 'undefined') {
      if (!localStorage.getItem('flowerp_v2_light_init')) {
        localStorage.setItem('flowerp_v2_light_init', '1');
        localStorage.setItem('flowerp_theme', 'fintech');
        return 'fintech';
      }
      const saved = localStorage.getItem('flowerp_theme') as AppTheme;
      if (saved && THEME_OPTIONS.some(t => t.id === saved)) return saved;
    }
    return 'fintech';
  });

  const [fontSize, setFontSizeState] = useState<FontSize>(() => {
    if (typeof window !== 'undefined') {
      if (!localStorage.getItem('flowerp_v2_font_init')) {
        localStorage.setItem('flowerp_v2_font_init', '1');
        localStorage.setItem('flowerp_font_size', 'medium');
        return 'medium';
      }
      const saved = localStorage.getItem('flowerp_font_size') as FontSize;
      if (saved && FONT_SIZE_CONFIG[saved]) return saved;
    }
    return 'medium'; // Default to medium (17.5px) for clear, effortless readability
  });

  // Apply theme to HTML root element
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('flowerp_theme', theme);
    }
  }, [theme]);

  // Apply font size to HTML root element (CSS uses data-font-size to scale hardcoded px text classes too)
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const config = FONT_SIZE_CONFIG[fontSize] || FONT_SIZE_CONFIG.medium;
      document.documentElement.style.fontSize = config.px;
      document.documentElement.setAttribute('data-font-size', fontSize);
      localStorage.setItem('flowerp_font_size', fontSize);
    }
  }, [fontSize]);

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
  };

  const setFontSize = (newSize: FontSize) => {
    setFontSizeState(newSize);
  };

  const cycleTheme = () => {
    const currentIndex = THEME_OPTIONS.findIndex(t => t.id === theme);
    const nextIndex = (currentIndex + 1) % THEME_OPTIONS.length;
    setThemeState(THEME_OPTIONS[nextIndex].id);
  };

  const fontSizes: FontSize[] = ['normal', 'medium', 'large', 'xlarge'];

  const increaseFontSize = () => {
    const idx = fontSizes.indexOf(fontSize);
    if (idx < fontSizes.length - 1) {
      setFontSizeState(fontSizes[idx + 1]);
    }
  };

  const decreaseFontSize = () => {
    const idx = fontSizes.indexOf(fontSize);
    if (idx > 0) {
      setFontSizeState(fontSizes[idx - 1]);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        fontSize,
        setFontSize,
        cycleTheme,
        increaseFontSize,
        decreaseFontSize
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

