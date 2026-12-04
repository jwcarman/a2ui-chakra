// jsdom has no layout: the Menu's popper positioning needs a ResizeObserver.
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
