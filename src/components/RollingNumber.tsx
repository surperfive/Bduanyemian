import { motion } from 'motion/react';

interface RollingNumberProps {
  /** Formatted string containing digits and static punctuation, e.g. "¥1,100,000" or "¥284.7万" */
  value: string;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const DIGIT_HEIGHT_EM = 1.25;

/**
 * Slot-machine / odometer rolling digit display inspired by precision CRM stage counters.
 * Animates only compositor `transform` (y in em units) on individual numeric digits while
 * preserving exact text content for accessibility and tabular alignment.
 */
export function RollingNumber({ value, className = '' }: RollingNumberProps) {
  const chars = Array.from(value);

  return (
    <span
      className={`inline-flex items-center font-mono tabular-nums leading-[1.25] ${className}`}
      aria-label={value}
    >
      <span className="sr-only">{value}</span>
      {chars.map((char, idx) => {
        const digit = Number(char);
        const isDigit = char >= '0' && char <= '9' && Number.isInteger(digit);

        if (!isDigit) {
          return (
            <span
              key={`sep-${idx}-${char}`}
              aria-hidden="true"
              className="inline-flex items-center justify-center"
              style={{ height: `${DIGIT_HEIGHT_EM}em`, lineHeight: `${DIGIT_HEIGHT_EM}em` }}
            >
              {char}
            </span>
          );
        }

        // Key from right-to-left position so place values roll smoothly as numbers change
        const placeKey = `place-${chars.length - idx}`;

        return (
          <span
            key={placeKey}
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            style={{
              height: `${DIGIT_HEIGHT_EM}em`,
              lineHeight: `${DIGIT_HEIGHT_EM}em`,
            }}
          >
            <motion.span
              initial={false}
              animate={{ y: `${-digit * DIGIT_HEIGHT_EM}em` }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 26,
                mass: 0.75,
              }}
              className="flex flex-col items-center"
            >
              {DIGITS.map((d) => (
                <span
                  key={d}
                  className="block shrink-0"
                  style={{
                    height: `${DIGIT_HEIGHT_EM}em`,
                    lineHeight: `${DIGIT_HEIGHT_EM}em`,
                  }}
                >
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
