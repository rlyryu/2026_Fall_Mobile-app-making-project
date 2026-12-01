import { router } from 'expo-router';

/** Wherever a habit's name is shown, tapping it opens that habit's detail. */
export function openHabit(id: number): void {
  router.push({ pathname: '/habit/[id]', params: { id: String(id) } });
}
