import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO } from './motionConfig';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string | number> {
  id?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  align?: 'left' | 'right';
  className?: string;
  fullWidth?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
}

export function CustomSelect<T extends string | number>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  align = 'left',
  className = '',
  fullWidth = false,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  const updateCoords = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const minMenuWidth = Math.max(rect.width, 108);
    const left =
      align === 'right'
        ? Math.max(8, rect.right - minMenuWidth)
        : Math.min(rect.left, window.innerWidth - minMenuWidth - 8);
    setCoords({
      top: rect.bottom + 6,
      left,
      width: minMenuWidth,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, align, options.length]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleScrollOrResize = () => updateCoords();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setHighlightedIndex(selectedIndex);
      }
      return next;
    });
  };

  const handleSelect = (optValue: T) => {
    onChange(optValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      } else {
        const target = options[highlightedIndex];
        if (target) handleSelect(target.value);
      }
    }
  };

  const sizeClass =
    size === 'sm'
      ? 'h-8 rounded-lg px-2.5 text-xs gap-2'
      : size === 'lg'
        ? 'h-10 rounded-xl px-3.5 text-sm gap-2.5'
        : 'h-9 rounded-xl px-3 text-xs gap-2.5';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`inline-flex items-center justify-between border bg-white font-medium text-slate-800 transition-all duration-150 whitespace-nowrap ${sizeClass} ${
          fullWidth ? 'w-full' : ''
        } ${
          open
            ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15 text-[#0F2447]'
            : 'border-slate-200/90 hover:border-slate-300'
        } ${className}`}
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#1D4ED8]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.ul
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel}
                initial={{
                  opacity: 0,
                  y: -4,
                  clipPath: 'inset(0% 0% 100% 0% round 12px)',
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  clipPath: 'inset(0% 0% 0% 0% round 12px)',
                }}
                exit={{
                  opacity: 0,
                  y: -4,
                  clipPath: 'inset(0% 0% 100% 0% round 12px)',
                }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  minWidth: coords.width,
                }}
                className="z-[70] overflow-hidden rounded-xl border border-slate-200/85 bg-white/95 p-1.5 shadow-[0_14px_34px_-10px_rgba(15,36,71,0.18)] backdrop-blur-xl"
              >
                {options.map((option, idx) => {
                  const isSelected = option.value === value;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <li key={String(option.value)} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelect(option.value)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-100 whitespace-nowrap ${
                          size === 'lg' ? 'text-sm' : 'text-xs'
                        } ${
                          isSelected
                            ? 'bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                            : isHighlighted
                              ? 'bg-slate-100/80 text-slate-900'
                              : 'text-slate-700 hover:bg-[#F5F9FF] hover:text-[#1D4ED8]'
                        }`}
                      >
                        <span>{option.label}</span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" strokeWidth={2.4} aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
