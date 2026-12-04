// jsdom has no layout: Recharts' responsive containers need a ResizeObserver.
class ResizeObserverStub {
  observe(): void {
    // Nothing to watch: jsdom never resizes anything.
  }
  unobserve(): void {
    // Nothing was watched, so nothing to stop.
  }
  disconnect(): void {
    // No observations to tear down.
  }
}
globalThis.ResizeObserver = ResizeObserverStub;
