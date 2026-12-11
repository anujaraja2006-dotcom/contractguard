import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { WALKTHROUGH_STEPS } from './workflowData';
import { Step1AddContractDemo } from './Step1AddContractDemo';
import { Step2TrackDatesDemo } from './Step2TrackDatesDemo';
import { Step3TimelyRemindersDemo } from './Step3TimelyRemindersDemo';
import { Step4RenewConfidenceDemo } from './Step4RenewConfidenceDemo';

export const HowContractGuardWorks: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { amount: 0.25 });
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [beatIndex, setBeatIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayNonce, setReplayNonce] = useState(0);

  const activeStep = WALKTHROUGH_STEPS[activeStepIndex];
  const activeBeat = activeStep.beats[beatIndex] || activeStep.beats[0];
  const effectivePlaying = isPlaying && isInView && !prefersReducedMotion;

  // Auto-advance beats and steps smoothly while visible and playing
  useEffect(() => {
    if (!effectivePlaying) return;

    const timer = window.setTimeout(() => {
      if (beatIndex < activeStep.beats.length - 1) {
        setBeatIndex((prev) => prev + 1);
      } else {
        setActiveStepIndex((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
        setBeatIndex(0);
      }
    }, activeBeat.durationMs);

    return () => window.clearTimeout(timer);
  }, [effectivePlaying, activeStepIndex, beatIndex, activeStep.beats.length, activeBeat.durationMs, replayNonce]);

  const handleSelectStep = useCallback((idx: number) => {
    setActiveStepIndex(idx);
    setBeatIndex(0);
    setReplayNonce((n) => n + 1);
  }, []);

  const handlePrevStep = useCallback(() => {
    setActiveStepIndex((prev) => (prev - 1 + WALKTHROUGH_STEPS.length) % WALKTHROUGH_STEPS.length);
    setBeatIndex(0);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleNextStep = useCallback(() => {
    setActiveStepIndex((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
    setBeatIndex(0);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleReplayStep = useCallback(() => {
    setBeatIndex(0);
    setReplayNonce((n) => n + 1);
    if (!prefersReducedMotion) {
      setIsPlaying(true);
    }
  }, [prefersReducedMotion]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handleSelectBeat = useCallback((targetBeat: number) => {
    setBeatIndex(targetBeat);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNextStep();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrevStep();
    }
  };

  const renderActiveDemo = () => {
    const commonProps = {
      beatIndex,
      reducedMotion: prefersReducedMotion,
      onSelectBeat: handleSelectBeat,
    };

    switch (activeStepIndex) {
      case 0:
        return <Step1AddContractDemo key={`step-0-${replayNonce}`} {...commonProps} />;
      case 1:
        return <Step2TrackDatesDemo key={`step-1-${replayNonce}`} {...commonProps} />;
      case 2:
        return <Step3TimelyRemindersDemo key={`step-2-${replayNonce}`} {...commonProps} />;
      default:
        return <Step4RenewConfidenceDemo key={`step-3-${replayNonce}`} {...commonProps} />;
    }
  };

  const stepProgressFraction = (beatIndex + 1) / activeStep.beats.length;

  return (
    <section
      ref={sectionRef}
      id="how-contract-guard-works"
      onKeyDown={handleKeyDown}
      aria-label="How Contract Guard Works interactive walkthrough"
      className="contract-guard-workflow py-20 sm:py-28 bg-[#FAF9F6] border-y border-[#E7E5DF] overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-12 sm:mb-16"
        >
          <p className="text-sm font-medium text-[#5C6470] tracking-wide mb-2.5">
            Product Walkthrough
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0B1528] tracking-tight text-balance">
            How Contract Guard Works
          </h2>
          <p className="text-[#5C6470] text-base sm:text-lg mt-4 leading-relaxed">
            Every agreement deserves attention. We make managing your contracts effortless, from the
            first upload to the final renewal.
          </p>
        </motion.div>

        {/* Horizontal 4-Stage Navigation Track (01 -> 02 -> 03 -> 04) */}
        <div
          role="tablist"
          aria-label="Contract Guard workflow stages"
          className="mb-8 sm:mb-10"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {WALKTHROUGH_STEPS.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              const isPast = idx < activeStepIndex;
              return (
                <button
                  key={step.number}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  aria-controls={`workflow-panel-${step.number}`}
                  onClick={() => handleSelectStep(idx)}
                  className={`group relative text-left rounded-xl border px-4 py-3.5 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] ${
                    isActive
                      ? 'bg-white border-[#0B1528]/30 shadow-[0_6px_20px_-14px_rgba(11,21,40,0.22)]'
                      : 'bg-[#F4F3EE]/80 border-[#E7E5DF] hover:bg-white hover:border-[#D4D1C7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`font-serif text-xl font-semibold tabular-nums transition-colors ${
                        isActive
                          ? 'text-[#0B1528]'
                          : isPast
                            ? 'text-[#334155]'
                            : 'text-[#8A929E]'
                      }`}
                    >
                      {step.number}
                    </span>
                    {idx < WALKTHROUGH_STEPS.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 hidden lg:block transition-colors ${
                          isActive ? 'text-[#0B1528]' : 'text-[#C4C0B5]'
                        }`}
                      />
                    )}
                  </div>
                  <div
                    className={`text-sm font-semibold truncate transition-colors ${
                      isActive ? 'text-[#0B1528]' : 'text-[#475569] group-hover:text-[#0B1528]'
                    }`}
                  >
                    {step.title}
                  </div>

                  {/* Subtle Compositor Progress Bar Inside Active Stage */}
                  <div className="mt-3 h-0.5 w-full bg-[#ECEAE3] overflow-hidden rounded-full">
                    <motion.div
                      initial={false}
                      animate={{
                        scaleX: isActive ? stepProgressFraction : isPast ? 1 : 0,
                      }}
                      transition={{
                        duration: prefersReducedMotion ? 0.01 : 0.38,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: 'left center' }}
                      className={`h-full w-full ${
                        isActive ? 'bg-[#0B1528]' : 'bg-[#94A3B8]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Editorial Split Showcase */}
        <div
          id={`workflow-panel-${activeStep.number}`}
          role="tabpanel"
          aria-live="polite"
          className="rounded-2xl bg-white border border-[#E5E3DC] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_48px_-28px_rgba(11,21,40,0.14)] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Editorial Narrative Column */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#ECEAE3]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep.number}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6"
                >
                  {/* Step Numeral & Heading */}
                  <div>
                    <div className="flex items-baseline gap-3 mb-2">
                      <span className="font-serif text-5xl sm:text-6xl font-light text-[#0B1528] leading-none tabular-nums">
                        {activeStep.number}
                      </span>
                      <span className="text-xs font-medium text-[#64748B] tabular-nums">
                        Step {activeStep.index + 1} of {WALKTHROUGH_STEPS.length}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1528] tracking-tight mt-2">
                      {activeStep.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#5C6470] leading-relaxed mt-3">
                      {activeStep.description}
                    </p>
                  </div>

                  {/* Interactive Sub-Beat Selector */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
                      <span>Demonstration moment</span>
                      <span className="tabular-nums font-medium text-[#0B1528]">
                        {beatIndex + 1} / {activeStep.beats.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {activeStep.beats.map((beat, idx) => {
                        const isBeatActive = idx === beatIndex;
                        return (
                          <button
                            key={beat.id}
                            type="button"
                            onClick={() => handleSelectBeat(idx)}
                            className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] ${
                              isBeatActive
                                ? 'bg-[#0B1528] text-white'
                                : 'bg-[#FAF9F6] text-[#475569] border border-[#ECEAE3] hover:text-[#0B1528] hover:border-[#D4D1C7]'
                            }`}
                          >
                            <span className="tabular-nums opacity-75 mr-1.5">{idx + 1}.</span>
                            <span>{beat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Structured Action -> System -> Outcome Storytelling */}
                  <div className="pt-4 border-t border-[#ECEAE3] space-y-3.5">
                    <div>
                      <div className="text-xs font-semibold text-[#0B1528]">User Action</div>
                      <p className="text-sm text-[#475569] mt-0.5 leading-snug">
                        {activeBeat.userAction}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#F3F1EC]">
                      <div className="text-xs font-semibold text-[#0B1528]">System Response</div>
                      <p className="text-sm text-[#475569] mt-0.5 leading-snug">
                        {activeBeat.systemResponse}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#F3F1EC]">
                      <div className="text-xs font-semibold text-[#1D4B2C]">Result</div>
                      <p className="text-sm text-[#334155] font-medium mt-0.5 leading-snug">
                        {activeBeat.outcome}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Editorial Caption */}
              <div className="pt-6 mt-6 border-t border-[#ECEAE3]">
                <p className="font-serif italic text-lg text-[#0B1528]">
                  &ldquo;{activeStep.caption}&rdquo;
                </p>
              </div>
            </div>

            {/* Right Interactive Product Interface Demonstration Column */}
            <div className="lg:col-span-7 bg-[#F5F4EF] p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
              <div className="rounded-xl border border-[#DFDDD5] bg-white shadow-[0_12px_32px_-20px_rgba(11,21,40,0.18)] overflow-hidden flex flex-col h-full">
                {/* Realistic Contract Guard Application Top Bar */}
                <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#ECEAE3] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-md bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-[#0B1528] whitespace-nowrap">
                      Contract Guard
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      /
                    </span>
                    <span className="text-xs text-[#5C6470] truncate">
                      {activeStep.workspaceViewTitle}
                    </span>
                  </div>

                  <span className="text-[11px] font-medium text-[#5C6470] whitespace-nowrap shrink-0">
                    {activeBeat.label}
                  </span>
                </div>

                {/* Animated Interactive Product Stage */}
                <div className="flex-1">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeStepIndex}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.01 : 0.34,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="h-full"
                    >
                      {renderActiveDemo()}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Walkthrough Navigation & Playback Controls */}
          <div className="px-4 sm:px-6 lg:px-8 py-4 bg-[#FAF9F6] border-t border-[#ECEAE3] flex flex-wrap items-center justify-between gap-3">
            {/* Step Prev / Next */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevStep}
                aria-label="Previous walkthrough step"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#DCD9CF] bg-white hover:bg-[#F3F1EC] text-xs font-medium text-[#0B1528] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528]"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                aria-label="Next walkthrough step"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0B1528] hover:bg-[#16243D] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] focus-visible:ring-offset-2"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Progress Sequence 01 -> 02 -> 03 -> 04 */}
            <div
              aria-label="Walkthrough progress"
              className="hidden md:flex items-center gap-2 text-xs tabular-nums"
            >
              {WALKTHROUGH_STEPS.map((step, idx) => (
                <React.Fragment key={step.number}>
                  <button
                    type="button"
                    onClick={() => handleSelectStep(idx)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                      idx === activeStepIndex
                        ? 'font-semibold text-[#0B1528] underline underline-offset-4'
                        : 'text-[#8A929E] hover:text-[#0B1528]'
                    }`}
                  >
                    {step.number}
                  </button>
                  {idx < WALKTHROUGH_STEPS.length - 1 && (
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Play / Pause & Replay */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={prefersReducedMotion}
                aria-label={isPlaying ? 'Pause walkthrough animation' : 'Play walkthrough animation'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#DCD9CF] bg-white hover:bg-[#F3F1EC] text-xs font-medium text-[#0B1528] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528]"
              >
                {isPlaying && !prefersReducedMotion ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplayStep}
                aria-label="Replay current step animation"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#DCD9CF] bg-white hover:bg-[#F3F1EC] text-xs font-medium text-[#0B1528] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
