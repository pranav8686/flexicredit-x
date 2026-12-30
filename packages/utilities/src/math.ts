export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

export function percentile(sortedValues: readonly number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0] ?? 0;
  const clampedP = Math.max(0, Math.min(1, p));
  const idx = clampedP * (sortedValues.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const loVal = sortedValues[lo] ?? 0;
  const hiVal = sortedValues[hi] ?? 0;
  if (lo === hi) return loVal;
  return loVal + (hiVal - loVal) * (idx - lo);
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return percentile(sorted, 0.5);
}

export function stdDevPopulation(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  let sqSum = 0;
  for (const v of values) {
    const diff = v - avg;
    sqSum += diff * diff;
  }
  return Math.sqrt(sqSum / values.length);
}

export function medianAbsoluteDeviation(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const med = median(values);
  const absDevs = values.map((v) => Math.abs(v - med));
  return median(absDevs);
}

export function downsideDeviation(values: readonly number[], target: number): number {
  if (values.length === 0) return 0;
  let sqSum = 0;
  for (const v of values) {
    if (v < target) {
      const diff = target - v;
      sqSum += diff * diff;
    }
  }
  return Math.sqrt(sqSum / values.length);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
