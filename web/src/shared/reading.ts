/** Explicit bookmarks outrank the automatically remembered tab, even after a reload. */
export const READING_PLACE = "reading-place-v1";
export const BOOKMARK = "reading-bookmark-v1";

export type Place = { chapter: string; hash: string };
type StorageReader = Pick<Storage, "getItem">;

export function savedPlace(
  storage: StorageReader,
  chapters: readonly { id: string; url: string | null }[],
  pinnedOnly = false,
): Place | null {
  for (const key of pinnedOnly ? [BOOKMARK] : [BOOKMARK, READING_PLACE]) {
    try {
      const { chapter, hash } = JSON.parse(storage.getItem(key) ?? "null") ?? {};
      if (
        chapters.some((c) => c.id === chapter && c.url) &&
        typeof hash === "string" &&
        /^#[a-z][a-z0-9-]*(\/[a-z][a-z0-9-]*)?$/.test(hash)
      )
        return { chapter, hash };
    } catch {
      // An unreadable bookmark must not mask a working automatic entry.
    }
  }
  return null;
}

type Landmark = { id: string; top: number; bottom: number };

/** Use the section being read, even when its heading has scrolled off screen.
 * At a boundary prefer a new heading once the previous section is just a sliver. */
export function visibleSection(landmarks: readonly Landmark[], top: number, bottom: number): string | null {
  const visible = landmarks.filter(
    (item) => item.bottom > top && item.top < bottom && item.top < item.bottom && /^[a-z][a-z0-9-]*$/.test(item.id),
  );
  const line = top + Math.min(100, (bottom - top) * 0.25);
  return visible.filter((item) => item.top <= line).at(-1)?.id ?? visible[0]?.id ?? null;
}
