import React from 'react';
import { useBlog } from '../context/BlogContext';
import { CATEGORIES } from '../data/initialArticles';
import { SortOption } from '../types';
import { t, TranslationKey } from '../utils/translations';
import { 
  Sparkles, 
  Palette, 
  Cpu, 
  BrainCircuit, 
  Zap, 
  BookOpen, 
  LayoutGrid,
  List,
  Newspaper,
  GraduationCap,
  ShieldCheck,
  MonitorSmartphone,
  Utensils
} from 'lucide-react';

interface CategoryFilterProps {
  viewLayout: 'grid' | 'list';
  onLayoutChange: (layout: 'grid' | 'list') => void;
}

const ICONS_MAP: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="w-3.5 h-3.5" />,
  Palette: <Palette className="w-3.5 h-3.5" />,
  Cpu: <Cpu className="w-3.5 h-3.5" />,
  BrainCircuit: <BrainCircuit className="w-3.5 h-3.5" />,
  Zap: <Zap className="w-3.5 h-3.5" />,
  BookOpen: <BookOpen className="w-3.5 h-3.5" />,
  Newspaper: <Newspaper className="w-3.5 h-3.5" />,
  GraduationCap: <GraduationCap className="w-3.5 h-3.5" />,
  ShieldCheck: <ShieldCheck className="w-3.5 h-3.5" />,
  MonitorSmartphone: <MonitorSmartphone className="w-3.5 h-3.5" />,
  Utensils: <Utensils className="w-3.5 h-3.5" />,
};

const CATEGORY_TRANSLATION_KEYS: Record<string, TranslationKey> = {
  all: 'allStories',
  design: 'designCraft',
  technology: 'engineeringWeb',
  ai: 'aiFuture',
  productivity: 'productivity',
  culture: 'cultureEssays',
};

export const CategoryFilter: React.FC<CategoryFilterProps> = ({ viewLayout, onLayoutChange }) => {
  const { 
    selectedCategory, 
    setSelectedCategory, 
    readingSettings,
    currentLang
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  return (
    <div className="space-y-4 mb-8">
      {/* Category Pills Bar */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-2">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const translationKey = CATEGORY_TRANSLATION_KEYS[cat.id];
            const catName = translationKey ? t(currentLang, translationKey) : cat.name;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                id={`category-btn-${cat.id}`}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#FF7A00] text-white shadow-xs'
                    : isDarkMode 
                      ? 'bg-[#1C1C20] border border-[#2C2C2E] text-[#D1D1D6] hover:bg-[#26262A] hover:text-white'
                      : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 hover:text-stone-950'
                }`}
              >
                {ICONS_MAP[cat.icon] || <Sparkles className="w-3.5 h-3.5" />}
                <span>{catName}</span>
              </button>
            );
          })}
        </div>

        {/* View Layout Toggle */}
        <div className={`hidden sm:flex items-center p-1 rounded-xl shrink-0 border ${
          isDarkMode 
            ? 'bg-[#1C1C20] border-[#2C2C2E]' 
            : 'bg-stone-200/70 border-stone-200'
        }`}>
          <button
            onClick={() => onLayoutChange('grid')}
            id="layout-grid-btn"
            title="Tampilan Grid"
            className={`p-1.5 rounded-lg transition-all ${
              viewLayout === 'grid' 
                ? isDarkMode ? 'bg-[#26262A] text-[#FF7A00]' : 'bg-white text-stone-900 shadow-xs' 
                : isDarkMode ? 'text-[#8E8E93] hover:text-white' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => onLayoutChange('list')}
            id="layout-list-btn"
            title="Tampilan Daftar"
            className={`p-1.5 rounded-lg transition-all ${
              viewLayout === 'list' 
                ? isDarkMode ? 'bg-[#26262A] text-[#FF7A00]' : 'bg-white text-stone-900 shadow-xs' 
                : isDarkMode ? 'text-[#8E8E93] hover:text-white' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
