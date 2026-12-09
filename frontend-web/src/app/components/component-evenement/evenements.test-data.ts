import { defaultEvenements, getHeureEvenement, type Evenement } from './evenements.data';

const daysFromToday = new Map<string | number, number>([
  [1, -7],
  [2, -5],
  [3, 1],
  [4, 3],
  [5, 5],
  [6, 7],
  [7, 12],
]);

/** Creates event fixtures with dates relative to the current day for stable tests. */
export function createTestEvenements(): Evenement[] {
  return defaultEvenements.map((event) => {
    const days = daysFromToday.get(event.id);
    if (days === undefined) {
      throw new Error(`Missing date offset for event fixture ${event.id}`);
    }

    return {
      ...event,
      date: `${dateRelativeToToday(days)}T${getHeureEvenement(event.date)}:00`,
    };
  });
}

/** Returns the UTC calendar date at the requested offset from today. */
export function dateRelativeToToday(daysFromToday: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}
