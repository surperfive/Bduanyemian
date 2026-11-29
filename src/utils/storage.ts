import { INITIAL_APP_STATE } from '../data/seedData';
import type { AppState } from '../types/merchant';

const STORAGE_KEY = 'lanjing_b2b_merchant_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return INITIAL_APP_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.orders) ||
      !Array.isArray(parsed.todos) ||
      !Array.isArray(parsed.settlements)
    ) {
      return INITIAL_APP_STATE;
    }
    return {
      projects: parsed.projects,
      orders: parsed.orders,
      todos: parsed.todos,
      settlements: parsed.settlements,
      activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_APP_STATE.activities,
      settings: {
        ...INITIAL_APP_STATE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function resetAppState(): AppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return INITIAL_APP_STATE;
}
