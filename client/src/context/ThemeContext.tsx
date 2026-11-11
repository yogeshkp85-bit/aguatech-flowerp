import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppTheme = 'navy' | 'white' | 'sky' | 'charcoal' | 'slate';
export type FontSize = 'normal' | 'medium' | 'large' | 'xlarge';

export interface ThemeOption {
  id: AppTheme;
  name: string;
  previewColor: string;
  description: string;
  badge: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'navy',
    name: 'Midnight Navy',
    previewColor: '#071326',
    description: 'Current High-Contrast Industrial Dark Blue',
    badge: 'Original'
  },
  {
    id: 'white',
    name: 'Executive White',
    previewColor: '#f8fafc',
    description: 'Crisp & Clean Light Corporate Workspace',
    badge: 'Light'
  },
  {
    id: 'sky',
    name: 'Industrial Sky Blue',
    previewColor: '#0b2545',
    description: 'Vibrant Steel & Cyan Engineering Blue',
    badge: 'Steel'
  },
  {
    id: 'charcoal',
    name: 'Obsidian Charcoal',
    previewColor: '#090d14',
    description: 'Ultra-Dark Minimalist High-Contrast',
    badge: 'Dark'
  },
  {
    id: 'slate',
    name: 'Titanium Slate',
    previewColor: '#171f2c',
    description: 'Soft Matte Cool Gray for Reduced Eye Strain',
    badge: 'Matte'
  }
];

export const FONT_SIZE_CONFIG: Record<FontSize, { label: string; px: string; scale: string }> = {
  normal: { label: 'Compact', px: '16px', scale: '100%' },
  medium: { label: 'Medium (Readable)', px: '17.5px', scale: '110%' },
  large: { label: 'Large (Clear)', px: '19px', scale: '120%' },
  xlarge: { label: 'Extra Large', px: '20.5px', scale: '130%' }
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
      const saved = localStorage.getItem('flowerp_theme') as AppTheme;
      if (saved && THEME_OPTIONS.some(t => t.id === saved)) return saved;
    }
    return 'navy';
  });

  const [fontSize, setFontSizeState] = useState<FontSize>(() => {
    if (typeof window !== 'undefined') {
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

  // Apply font size to HTML root element
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const config = FONT_SIZE_CONFIG[fontSize] || FONT_SIZE_CONFIG.medium;
      document.documentElement.style.fontSize = config.px;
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

