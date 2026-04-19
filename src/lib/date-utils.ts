export type DaySelection =
  | { type: 'weekday', value: number } // 0-6 for Sun-Sat
  | { type: 'monthday', value: number }; // 1-31 or -1 to -31

export function calculateDayRange(selection: DaySelection): { start: number; end: number } {
  const now = new Date();
  let targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (selection.type === 'weekday') {
    const currentDay = now.getDay();
    const diff = selection.value - currentDay;
    targetDate.setDate(now.getDate() + diff);
  } else {
    if (selection.value > 0) {
      targetDate = new Date(now.getFullYear(), now.getMonth(), selection.value);
    } else {
      // Negative value: -1 is last day of month
      // new Date(year, month + 1, 0) gives the last day of the current month
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      targetDate = new Date(now.getFullYear(), now.getMonth(), lastDay.getDate() + selection.value + 1);
    }
  }

  targetDate.setHours(0, 0, 0, 0);
  const start = Math.floor(targetDate.getTime() / 1000);
  const end = start + 24 * 60 * 60 - 1;

  return { start, end };
}

export function formatDayLabel(selection: DaySelection): string {
  if (selection.type === 'weekday') {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][selection.value];
  } else {
    return selection.value > 0 ? `Day ${selection.value}` : `Last ${Math.abs(selection.value)}`;
  }
}
