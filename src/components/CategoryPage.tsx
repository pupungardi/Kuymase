import React from 'react';
import { useBlog } from '../context/BlogContext';
import { ArticleCard } from './ArticleCard';
import { ArrowLeft } from 'lucide-react';

export const CategoryPage: React.FC = () => {
  const { activeCategory, selectedTag, articles, openMenu, readingSettings } = useBlog();
  const isDarkMode = readingSettings.theme === 'dark';

  if (!activeCategory) return null;

  const categoryLabelMap: Record<string, string> = {
    technology: 'Technology',
    design: 'Design',
    culinary: 'Kuliner',
    ai: 'AI',
    gadget: 'Gadget',
    artikel: 'Artikel',
    tutorial: 'Tutorial',
    'cyber-security': 'Cyber Security',
    more: 'All Articles'
  };

  const filteredArticles = articles.filter(article => {
    const category = article.category?.toLowerCase() || '';
    const active = activeCategory.toLowerCase();

    // Check category match
    let categoryMatch = false;
    if (active === 'technology') {
      categoryMatch = ['technology', 'engineering', 'tech', 'software'].includes(category);
    } else if (active === 'design') {
      categoryMatch = ['design', 'ui/ux', 'desain'].includes(category);
    } else if (active === 'culinary') {
      categoryMatch = ['kuliner', 'food', 'culinary'].includes(category);
    } else if (active === 'ai') {
      categoryMatch = ['ai', 'artificial intelligence', 'machine learning'].includes(category) || article.tags?.some(t => t.toLowerCase().includes('ai'));
    } else if (active === 'gadget') {
      categoryMatch = ['gadget', 'devices', 'hardware', 'smartphone'].includes(category) || article.tags?.some(t => t.toLowerCase().includes('gadget'));
    } else if (active === 'artikel' || active === 'article') {
      categoryMatch = true;
    } else if (active === 'tutorial') {
      categoryMatch = ['tutorial', 'technology', 'design', 'coding'].includes(category) || article.tags?.some(t => t.toLowerCase().includes('tutorial') || t.toLowerCase().includes('coding') || t.toLowerCase().includes('panduan') || t.toLowerCase().includes('tips'));
    } else if (active === 'cyber-security' || active === 'security') {
      categoryMatch = ['cyber-security', 'cyber security', 'cybersecurity', 'security', 'technology'].includes(category) || article.tags?.some(t => t.toLowerCase().includes('security') || t.toLowerCase().includes('cyber') || t.toLowerCase().includes('keamanan'));
    } else {
      categoryMatch = category === active || category.includes(active) || active.includes(category);
    }

    if (!categoryMatch) return false;

    // Check tag match if a subtopic/tag was selected
    if (selectedTag) {
      const tagLower = selectedTag.toLowerCase().trim();
      const hasTag = article.tags?.some(t => 
        t.toLowerCase().includes(tagLower) || tagLower.includes(t.toLowerCase())
      );
      const titleMatch = article.title?.toLowerCase().includes(tagLower) || (article.title_id && article.title_id.toLowerCase().includes(tagLower));
      const summaryMatch = article.summary?.toLowerCase().includes(tagLower) || (article.summary_id && article.summary_id.toLowerCase().includes(tagLower));
      const categoryHasTag = category.includes(tagLower) || tagLower.includes(category);
      if (!hasTag && !titleMatch && !summaryMatch && !categoryHasTag) {
        return false;
      }
    }

    return true;
  });

  const displayTitle = selectedTag 
    ? `${categoryLabelMap[activeCategory.toLowerCase()] || activeCategory} • ${selectedTag}`
    : categoryLabelMap[activeCategory.toLowerCase()] || activeCategory;

  return (
    <div className={`pb-6 min-h-screen ${isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'}`}>
      <div className={`sticky top-0 z-10 p-4 border-b ${
        isDarkMode ? 'border-stone-800 bg-[#121214]/90' : 'border-stone-200 bg-[#F8F9FA]/90'
      } backdrop-blur-sm flex items-center gap-3`}>
        <button 
          onClick={openMenu} 
          className={`p-2 -ml-2 rounded-full ${
            isDarkMode ? 'hover:bg-stone-800 text-stone-300' : 'hover:bg-stone-200 text-stone-700'
          } transition-colors`}
          aria-label="Kembali ke Menu"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold capitalize">{displayTitle}</h1>
      </div>
      
      <div className="p-4 space-y-4">
        {filteredArticles.length > 0 ? (
          filteredArticles.map(article => (
            <ArticleCard key={article.id} article={article} />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <p className="text-stone-500 dark:text-stone-400">Tidak ada artikel ditemukan</p>
            <button 
              onClick={openMenu} 
              className="bg-[#FF7A00] hover:bg-[#ff8a1a] text-white font-medium px-4 py-2 rounded-xl transition-all"
            >
              Kembali ke Menu
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
