interface MonogramAvatarProps {
  label: string;
  tone: 'navy' | 'cobalt' | 'slate' | 'steel';
  size?: 'sm' | 'md';
}

const TONE_CLASSES: Record<MonogramAvatarProps['tone'], string> = {
  navy: 'bg-[#0F2447] text-white',
  cobalt: 'bg-[#1D4ED8] text-white',
  steel: 'bg-[#334E73] text-white',
  slate: 'bg-[#E2E8F0] text-[#1E293B]',
};

export function MonogramAvatar({ label, tone, size = 'md' }: MonogramAvatarProps) {
  const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-xs';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-semibold tracking-tight ${sizeClass} ${TONE_CLASSES[tone]}`}
    >
      {label.slice(0, 2)}
    </span>
  );
}
