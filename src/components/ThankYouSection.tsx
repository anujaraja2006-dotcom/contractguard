import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowRight } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface ThankYouSectionProps {
  t: TranslationDictionary;
  onBackToTop: () => void;
  onExploreMore?: () => void;
}

export const ThankYouSection: React.FC<ThankYouSectionProps> = ({
  t: _t,
  onBackToTop,
  onExploreMore,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const revealClass = isVisible
    ? 'opacity-100 translate-y-0 blur-0'
    : 'opacity-0 translate-y-2 blur-[2px]';

  return (
    <section
      id="thank-you-section"
      ref={sectionRef}
      className="relative w-full min-h-[85vh] flex flex-col justify-center items-center text-center px-4 sm:px-6 lg:px-8 py-20 sm:py-28 overflow-x-clip overflow-y-hidden bg-[#F5F1EA] text-[#2B2926] border-t border-[#E6DFD3] selection:bg-[#192B24] selection:text-white"
    >
      {/* Soft Ambient Warm Glow & Subtle Botanical Shadow Accent */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
        <div className="absolute -top-20 -right-16 w-72 h-96 bg-[#1C1B19]/[0.07] blur-[18px] rotate-12 rounded-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F5F1EA]/90 via-[#F5F1EA]/75 to-[#F5F1EA]/95" />
      </div>

      {/* Centered Content Container */}
      <div className="relative z-10 w-full max-w-[680px] mx-auto flex flex-col items-center justify-center my-auto">
        {/* 1. Main Headline */}
        <h2
          className={`font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#1E1D1B] leading-tight inline-flex items-center justify-center gap-3 sm:gap-4 mb-7 sm:mb-9 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '0ms' }}
        >
          <span aria-hidden="true" className="text-3xl sm:text-4xl lg:text-[2.6rem]">
            🌟
          </span>
          <span>Thank You!</span>
          <span aria-hidden="true" className="text-3xl sm:text-4xl lg:text-[2.6rem]">
            🌟
          </span>
        </h2>

        {/* 2. First Quote Block */}
        <div
          className={`my-1 sm:my-2 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '300ms' }}
        >
          <blockquote className="font-serif italic text-lg sm:text-[1.35rem] text-[#5C5852] leading-relaxed max-w-xl mx-auto px-4">
            &ldquo;Great things are never achieved alone; they are built together with support,
            guidance, and encouragement.&rdquo;
          </blockquote>
        </div>

        {/* Thin Horizontal Divider with Sprout */}
        <div
          className={`flex items-center justify-center gap-3 my-6 sm:my-7 w-full transition-all duration-700 ease-out ${
            isVisible ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-75'
          }`}
          style={{ transitionDelay: '550ms' }}
        >
          <div className="w-16 sm:w-20 h-px bg-gradient-to-r from-transparent to-[#D5CEC2]" />
          <span aria-hidden="true" className="text-xs leading-none">
            🌱
          </span>
          <div className="w-16 sm:w-20 h-px bg-gradient-to-l from-transparent to-[#D5CEC2]" />
        </div>

        {/* 3. Body Paragraphs — Each Paragraph Appears Individually From Empty */}
        <div className="mb-7 sm:mb-8 space-y-4 text-[#4A4640] text-sm sm:text-base leading-relaxed max-w-[540px] mx-auto px-2">
          <p
            className={`transition-all duration-700 ease-out ${revealClass}`}
            style={{ transitionDelay: '750ms' }}
          >
            Thank you to everyone who took the time to attend, listen, and support our Contract
            Renewal Reminder Project.
          </p>
          <p
            className={`transition-all duration-700 ease-out ${revealClass}`}
            style={{ transitionDelay: '1050ms' }}
          >
            Your presence, valuable feedback, and encouragement mean a lot to us. We truly
            appreciate your time and interest in our work.
          </p>
        </div>

        {/* 4. Second Quote Block */}
        <div
          className={`my-1 sm:my-2 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '1350ms' }}
        >
          <blockquote className="font-serif italic text-lg sm:text-[1.35rem] text-[#5C5852] leading-relaxed max-w-lg mx-auto px-4">
            &ldquo;Every idea becomes stronger when it is shared, discussed, and improved
            together.&rdquo;
          </blockquote>
        </div>

        {/* Three Subtle Decorative Dots */}
        <div
          className={`flex items-center justify-center gap-2 mt-6 mb-5 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '1600ms' }}
          aria-hidden="true"
        >
          <span className="w-1 h-1 rounded-full bg-[#A8A298]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D52]" />
          <span className="w-1 h-1 rounded-full bg-[#A8A298]" />
        </div>

        {/* 5. Closing Line */}
        <p
          className={`font-sans font-medium text-[#3A3733] text-sm sm:text-base tracking-wide mb-5 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '1750ms' }}
        >
          Once again, thank you for being a part of our journey!{' '}
          <span aria-hidden="true">✨</span>
        </p>

        {/* 6. Standout Wish */}
        <p
          className={`font-serif font-bold text-xl sm:text-2xl text-[#1D5B3A] tracking-tight mb-9 flex items-center justify-center gap-2 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '2050ms' }}
        >
          <span aria-hidden="true" className="text-lg sm:text-xl">
            💙
          </span>
          <span>Thank You &amp; Have a Wonderful Day!</span>
        </p>

        {/* 7. Action Pill Controls */}
        <div
          className={`flex flex-wrap items-center justify-center gap-3 pt-1 transition-all duration-700 ease-out ${revealClass}`}
          style={{ transitionDelay: '2350ms' }}
        >
          <button
            type="button"
            onClick={onBackToTop}
            className="min-h-[44px] px-7 py-2.5 rounded-full bg-[#1C2D26] hover:bg-[#14221C] text-white text-xs font-semibold uppercase tracking-widest transition-colors duration-200 shadow-sm hover:shadow-md flex items-center gap-2 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#52B788]" />
            <span>Back to Top</span>
          </button>

          {onExploreMore && (
            <button
              type="button"
              onClick={onExploreMore}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#2B2926] border border-[#DFD8CC] text-xs font-semibold tracking-wide transition-colors duration-200 shadow-2xs hover:shadow-md flex items-center gap-2 cursor-pointer"
            >
              <span>Explore Platform</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#5C5852]" />
            </button>
          )}
        </div>
      </div>

      {/* Subtle Footer Note */}
      <div
        className={`relative z-10 mt-16 sm:mt-20 text-[10px] sm:text-xs text-[#7A756D] font-sans tracking-[0.16em] uppercase flex items-center gap-2 select-none transition-all duration-700 ease-out ${revealClass}`}
        style={{ transitionDelay: '2600ms' }}
      >
        <span>CONTRACTLY</span>
        <span>&bull;</span>
        <span>Contract Renewal Reminder Project</span>
      </div>
    </section>
  );
};
