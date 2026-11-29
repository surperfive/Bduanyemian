export const SLIDE_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 36,
  mass: 0.8,
};

export const DRAWER_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 38,
  mass: 0.9,
};

export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
