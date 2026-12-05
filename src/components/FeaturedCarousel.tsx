import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Article } from '../types';
import { useBlog } from '../context/BlogContext';
import { getLocalizedArticle, t } from '../utils/translations';
import { motion, AnimatePresence, PanInfo } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Clock
} from 'lucide-react';

interface FeaturedCarouselProps {
  articles: Article[];
  autoPlayInterval?: number; // default 5000ms
}

export const FeaturedCarousel: React.FC<FeaturedCarouselProps> = ({ 
  articles, 
  autoPlayInterval = 5000 
}) => {
  const { 
    readArticle, 
    readingSettings,
    currentLang 
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [direction, setDirection] = useState<number>(1);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const totalSlides = articles.length;

  const goToSlide = useCallback((index: number, newDirection?: number) => {
    if (totalSlides === 0) return;
    const targetDirection = newDirection !== undefined 
      ? newDirection 
      : index > currentIndex ? 1 : -1;
    setDirection(targetDirection);
    setCurrentIndex((index + totalSlides) % totalSlides);
  }, [currentIndex, totalSlides]);

  const handleNext = useCallback(() => {
    goToSlide(currentIndex + 1, 1);
  }, [currentIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    goToSlide(currentIndex - 1, -1);
  }, [currentIndex, goToSlide]);

  // Handle Automatic sliding
  useEffect(() => {
    if (totalSlides <= 1) return;

    if (!isPlaying || isHovered) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    timerRef.current = setTimeout(() => {
      handleNext();
    }, autoPlayInterval);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentIndex, isPlaying, isHovered, autoPlayInterval, totalSlides, handleNext]);

  // Handle Drag
  const handleDragEnd = (e: any, { offset, velocity }: PanInfo) => {
    const swipe = Math.abs(offset.x) * velocity.x;

    if (swipe < -10000 || offset.x < -50) {
      handleNext();
    } else if (swipe > 10000 || offset.x > 50) {
      handlePrev();
    }
  };

  if (totalSlides === 0) return null;

  const rawArticle = articles[currentIndex];
  const currentArticle = getLocalizedArticle(rawArticle, currentLang);
  
  // Slide animation variants
  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 300, damping: 30 },
        opacity: { duration: 0.35 }
      }
    },
    exit: (dir: number) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0,
      transition: {
        x: { type: 'spring' as const, stiffness: 300, damping: 30 },
        opacity: { duration: 0.25 }
      }
    })
  };

  return (
    <section 
      id="automatic-featured-carousel"
      aria-label="Carousel Artikel Unggulan Otomatis"
      className="relative rounded-2xl overflow-hidden shadow-lg border border-black/5 dark:border-white/5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsPlaying(false)}
      onTouchEnd={() => setIsPlaying(true)}
    >
      {/* Main Slide Stage (2:1 aspect ratio) */}
      <div className="relative w-full aspect-[2/1] overflow-hidden bg-[#121214] touch-pan-y">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={currentArticle.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={1}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
          >
            <div className="relative w-full h-full flex flex-col justify-end group/img overflow-hidden">
              
              {/* Background Image full width & height */}
              <img
                src={currentArticle.coverImage}
                alt={currentArticle.title}
                onClick={() => readArticle(currentArticle)}
                className="absolute inset-0 w-full h-full object-cover cursor-pointer group-hover/img:scale-105 transition-transform duration-1000 ease-out z-0 pointer-events-none"
              />
              
              {/* Dark Gradient Overlay for text readability */}
              <div 
                className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black via-black/40 to-transparent opacity-95" 
              />

              {/* Content Panel Overlaid at the Bottom */}
              <div 
                className="relative z-20 p-5 sm:p-8 w-full h-full flex flex-col justify-end cursor-pointer"
                onClick={() => readArticle(currentArticle)}
              >
                <div className="w-full max-w-4xl space-y-2 sm:space-y-3 mb-6 sm:mb-4">
                  
                  {/* Category Badge */}
                  <span className="inline-block px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-[#FF7A00] text-white shadow-md">
                    {currentArticle.category}
                  </span>

                  {/* Headline Title */}
                  <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold tracking-tight text-white leading-tight drop-shadow-md line-clamp-2">
                    {currentArticle.title}
                  </h2>
                  
                  {/* Optional: Read time */}
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-gray-300">
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    {currentArticle.readTimeMinutes} {t(currentLang, 'minRead')}
                  </div>

                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Circular Prev/Next Arrow Buttons (Absolute Centered Vertically) */}
        {totalSlides > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/50"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-6 h-6 -ml-0.5" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/50"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-6 h-6 ml-0.5" />
            </button>
          </>
        )}

        {/* Small Dot Indicators (Bottom Overlaid) */}
        {totalSlides > 1 && (
          <div className="absolute bottom-4 left-0 right-0 z-30 flex items-center justify-center gap-2">
            {articles.map((art, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={art.id}
                  onClick={() => goToSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`transition-all duration-300 rounded-full ${
                    isActive 
                      ? 'w-6 h-2 bg-[#8B5CF6]' // Purple/Orange accent
                      : 'w-2 h-2 bg-white/50 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
