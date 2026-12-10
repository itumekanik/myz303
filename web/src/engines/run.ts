/**
 * Long computations that keep the page drawing: a computation is a generator that yields now and then, and
 * runSliced() runs it in slices of a few milliseconds (chapter 5's training, chapter 6's BPE, SVD and word2vec).
 */

/** Runs a generator to its end. */
export function finish<T>(gen: Generator<unknown, T>): T {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

const tick = (): Promise<void> =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(0);
  });

/**
 * Runs a generator in slices of about `budget` ms, letting the page draw in between (a message, not a timer:
 * timers are slowed down in background tabs). Returns null if shouldStop() turns true between two slices.
 */
export async function runSliced<T>(gen: Generator<unknown, T>, shouldStop: () => boolean = () => false, budget = 12): Promise<T | null> {
  let deadline = performance.now() + budget;
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
    if (performance.now() > deadline) {
      await tick();
      if (shouldStop()) return null;
      deadline = performance.now() + budget;
    }
  }
}
