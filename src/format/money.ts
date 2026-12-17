/** Money is integer minor units from Laravel (cents). Never compute totals here; only format them. */
export function formatKes(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) {
    return '';
  }

  const sign = cents < 0 ? '-' : '';
  const [whole, fraction] = (Math.abs(cents) / 100).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${sign}KES ${grouped}.${fraction}`;
}

/** Weights are integer grams from Laravel. */
export function formatKg(grams: number | null | undefined): string {
  if (grams === null || grams === undefined) {
    return '';
  }

  return `${(grams / 1000).toFixed(3)} kg`;
}
