/** Longest consecutive run of days with count > 0. */
export function longestStreak(dailyCounts: number[]): number {
  let max = 0;
  let current = 0;
  for (const c of dailyCounts) {
    if (c > 0) {
      current++;
      max = Math.max(max, current);
    } else {
      current = 0;
    }
  }
  return max;
}

/** Current streak: consecutive days with count > 0 ending at the last day. */
export function currentStreak(dailyCounts: number[]): number {
  let n = 0;
  for (let i = dailyCounts.length - 1; i >= 0; i--) {
    if (dailyCounts[i] > 0) n++;
    else break;
  }
  return n;
}
