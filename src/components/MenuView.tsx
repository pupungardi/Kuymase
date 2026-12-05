import React, { useState, useMemo } from 'react';
import { useBlog } from '../context/BlogContext';
import { 
  ChevronDown, 
  Cpu, 
  Utensils, 
  PenTool, 
  Sparkles, 
  MonitorSmartphone,
  Newspaper,
  GraduationCap,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const MenuView: React.FC = () => {
  const {
    openCategory,
    setSelectedTag,
    readingSettings,
    articles
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';
  const [expandedCategory, setExpandedCategory] = useState<string | null>('technology');

  // App Categories (matching the data)
  const categories = [
    { id: 'technology', label: 'Technology', icon: <Cpu className="w-5 h-5" /> },
    { id: 'design', label: 'Design', icon: <PenTool className="w-5 h-5" /> },
    { id: 'culinary', label: 'Kuliner', icon: <Utensils className="w-5 h-5" /> },
    { id: 'ai', label: 'AI', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'gadget', label: 'Gadget', icon: <MonitorSmartphone className="w-5 h-5" /> },
    { id: 'artikel', label: 'Artikel', icon: <Newspaper className="w-5 h-5" /> },
    { id: 'tutorial', label: 'Tutorial', icon: <GraduationCap className="w-5 h-5" /> },
    { id: 'cyber-security', label: 'Cyber Security', icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  // Fallback tags if articles don't provide any for a category
  const fallbackTags: Record<string, string[]> = {
    technology: ['Engineering & Web', 'Tutorial Coding', 'Source Code'],
    design: ['UI/UX', 'Typography', 'Color Theory'],
    culinary: ['Resep', 'Review', 'Tips'],
    ai: ['Machine Learning', 'Agents', 'AI & Future'],
    gadget: ['Review', 'Tips & Trik', 'Berita'],
    artikel: ['Opini & Esai', 'Wawasan & Analisis', 'Kisah Inspiratif', 'Budaya Digital'],
    tutorial: ['Pemrograman Web', 'Frontend React & TypeScript', 'Tips & Trik UI/UX', 'Backend & Database'],
    'cyber-security': ['Network Security', 'Ethical Hacking & Pentest', 'Privasi & Enkripsi Data', 'Keamanan Cloud & API']
  };

  // Dynamically extract real tags from existing articles
  const tagsByCategory = useMemo(() => {
    const map: Record<string, string[]> = {};
    articles.forEach(article => {
      const cat = article.category.toLowerCase();
      if (!map[cat]) map[cat] = [];
      article.tags.forEach(tag => {
        if (!map[cat].includes(tag)) {
          map[cat].push(tag);
        }
      });
    });
    return map;
  }, [articles]);

  const handleSubTopicClick = (categoryId: string, tag: string | null) => {
    setSelectedTag(tag);
    openCategory(categoryId);
  };

  return (
    <div className={`px-4 pt-4 pb-20 min-h-screen space-y-3 ${isDarkMode ? 'bg-[#131313] text-white' : 'bg-[#F8F9FA] text-stone-900'}`}>
      
      {categories.map((cat) => {
        const isExpanded = expandedCategory === cat.id;
        const dynamicTags = tagsByCategory[cat.id] && tagsByCategory[cat.id].length > 0 
          ? tagsByCategory[cat.id] 
          : fallbackTags[cat.id] || [];

        const subTopics = [
          { label: `Semua ${cat.label}`, tag: null },
          ...dynamicTags.map(t => ({ label: t, tag: t }))
        ];

        return (
          <div 
            key={cat.id}
            className={`rounded-2xl overflow-hidden shadow-sm transition-colors border ${
              isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200'
            }`}
          >
            {/* Accordion Header */}
            <button 
              onClick={() => setExpandedCategory(isExpanded ? null : cat.id)}
              className="w-full flex items-center justify-between p-4 focus:outline-none"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isDarkMode ? 'bg-[#8B5CF6]/20' : 'bg-[#8B5CF6]/10'
                }`}>
                  <div className={isDarkMode ? 'text-[#D0BCFF]' : 'text-[#8B5CF6]'}>
                    {cat.icon}
                  </div>
                </div>
                <span className={`font-semibold text-[16px] ${
                  isDarkMode ? 'text-[#D0BCFF]' : 'text-[#8B5CF6]'
                }`}>
                  {cat.label}
                </span>
              </div>
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <ChevronDown className={`w-5 h-5 ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}`} />
              </motion.div>
            </button>

            {/* Accordion Body (Tree View) */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="relative pl-11 pr-4 pb-4 pt-1">
                    {/* Vertical Guide Line */}
                    <div className={`absolute left-[38px] top-0 bottom-8 w-[2px] ${
                      isDarkMode ? 'bg-[#2C2C2E]' : 'bg-stone-200'
                    }`} />

                    <div className="space-y-1">
                      {subTopics.map((topic, idx) => (
                        <div key={idx} className="relative flex items-center">
                          {/* Horizontal Connector */}
                          <div className={`absolute -left-[22px] w-[16px] h-[2px] ${
                            isDarkMode ? 'bg-[#2C2C2E]' : 'bg-stone-200'
                          }`} />

                          <button
                            onClick={() => handleSubTopicClick(cat.id, topic.tag)}
                            className={`w-full flex items-center gap-3 py-3 px-3 rounded-xl transition-colors active:scale-[0.98] text-left ${
                              isDarkMode 
                                ? 'text-[#A1A1AA] hover:text-white hover:bg-[#2A2A2E] active:bg-[#8B5CF6]/20 active:text-[#D0BCFF]' 
                                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100 active:bg-[#8B5CF6]/10 active:text-[#8B5CF6]'
                            }`}
                          >
                            <span className="font-medium text-[15px]">{topic.label}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};
