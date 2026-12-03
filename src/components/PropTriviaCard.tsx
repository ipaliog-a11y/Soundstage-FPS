import { ChevronLeft, ChevronRight, Volume2, X } from 'lucide-react';
import { PropDescriptor } from '../types/soundstage';

interface PropTriviaCardProps {
  prop: PropDescriptor;
  index: number;
  total: number;
  dockCollapsed: boolean;
  onTriggerAction: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function PropTriviaCard({
  prop,
  index,
  total,
  dockCollapsed,
  onTriggerAction,
  onPrev,
  onNext,
  onClose,
}: PropTriviaCardProps) {
  return (
    <aside
      aria-label="Scene prop details"
      className={`fixed left-1/2 -translate-x-1/2 z-20 w-[min(560px,92vw)] rounded-xl bg-[#161412]/95 border border-[#F5F2EB]/14 shadow-[0_18px_48px_rgba(0,0,0,0.58)] px-5 py-4 transition-transform duration-200 ease-out pointer-events-auto ${
        dockCollapsed ? 'bottom-14' : 'bottom-[118px] sm:bottom-[104px]'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#A69F92]">
            <span>{prop.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{prop.showRef}</span>
          </div>
          <h2
            className="mt-1 text-lg sm:text-xl font-medium tracking-tight text-[#F5F2EB] leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {prop.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Step back (Esc)"
          aria-label="Step back to free walk"
          className="shrink-0 p-1.5 rounded-lg text-[#A69F92] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#D99B43]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="mt-2 text-sm text-[#E4DFD4] leading-relaxed">{prop.description}</p>
      <p className="mt-2 text-xs text-[#A69F92] leading-relaxed">{prop.productionNote}</p>

      <div className="mt-4 pt-3 border-t border-[#F5F2EB]/10 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onTriggerAction}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#D99B43] text-[#141311] hover:bg-[#E5AA52] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5F2EB]"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{prop.actionLabel}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous highlight"
              className="p-1.5 rounded-lg text-[#D6D0C4] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#D99B43]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span
              className="text-xs text-[#A69F92] px-1.5 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {index + 1} / {total}
            </span>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next highlight"
              className="p-1.5 rounded-lg text-[#D6D0C4] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#D99B43]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#D6D0C4] hover:text-[#F5F2EB] bg-[#F5F2EB]/8 hover:bg-[#F5F2EB]/14 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43]"
          >
            Step Back
          </button>
        </div>
      </div>
    </aside>
  );
}
