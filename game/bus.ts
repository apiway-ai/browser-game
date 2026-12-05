// The bridge between the game (Phaser) and the page around it (React overlays: name, leaderboard, install hint).

type Events = {
  "game-over": { score: number; best: number; newBest: boolean };
  "open-leaderboard": void;
  "ask-nickname": void;
  share: void;
};

type Handler<T> = (payload: T) => void;
const handlers = new Map<keyof Events, Set<Handler<never>>>();

export function on<K extends keyof Events>(event: K, fn: Handler<Events[K]>): () => void {
  const set = handlers.get(event) ?? new Set();
  set.add(fn as Handler<never>);
  handlers.set(event, set);
  return () => set.delete(fn as Handler<never>);
}

export function emit<K extends keyof Events>(event: K, ...payload: Events[K] extends void ? [] : [Events[K]]): void {
  for (const fn of handlers.get(event) ?? []) (fn as Handler<unknown>)(payload[0]);
}
