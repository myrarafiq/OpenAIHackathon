/** A personal awareness target, never a scientific definition of excessive use. */
export function shouldShowTargetReaction(input: {
  enabled: boolean;
  alreadyShown: boolean;
  responseCompleted: boolean;
  coverage: 'complete' | 'partial' | 'none';
  previousWh: number | null;
  nextWh: number | null;
  personalTargetWh: number | null;
}): boolean {
  const { previousWh: before, nextWh: after, personalTargetWh: target } = input;
  return input.enabled && !input.alreadyShown && input.responseCompleted
    && input.coverage === 'complete'
    && before !== null && after !== null && target !== null
    && Number.isFinite(before) && Number.isFinite(after) && Number.isFinite(target)
    && before >= 0 && target > 0 && before < target && after >= target;
}
