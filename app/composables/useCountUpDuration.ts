/**
 * How long a statistic counts up. Neighbours get different lengths, so they
 * settle one after another; with reduced motion the value shows at once.
 */
export const useCountUpDuration = () => {
  const reducedMotion = usePreferredReducedMotion()
  return (duration: number) => (reducedMotion.value === 'reduce' ? 0 : duration)
}
