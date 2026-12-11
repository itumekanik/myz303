/**
 * The learning path. scripts/build.mjs reads every src/chapters/<id>/chapter.json, sorts them by
 * "order" and injects the list as __CHAPTERS__, so adding a chapter folder is enough to put it
 * on the path (in the chapter menu, on the start page and in glossary links).
 */

export interface Text {
  tr: string;
  en: string;
}

export interface ChapterRoute {
  question: Text;
  task: Text;
  takeaway: Text;
  tab: string;
  section?: string;
}

export interface ChapterInfo {
  id: string;
  /** 1, 2, 3 … in path order. */
  number: number;
  /** The chapter's page ("perceptron.html"), or null while the chapter is still to come. */
  url: string | null;
  year: string;
  short: string;
  title: Text;
  sub: Text;
  route?: ChapterRoute;
}

declare const __CHAPTERS__: ChapterInfo[];

export const CHAPTERS: ChapterInfo[] = __CHAPTERS__;

const READING_PLACE = "reading-place-v1";

export function saveReadingPlace(chapter: string, hash: string): void {
  try {
    localStorage.setItem(READING_PLACE, JSON.stringify({ chapter, hash }));
  } catch {
    // The course also works with storage disabled.
  }
}

export function readingPlace(): { title: Text; href: string } | null {
  try {
    const { chapter, hash } = JSON.parse(localStorage.getItem(READING_PLACE) ?? "null") ?? {};
    const match = CHAPTERS.find((c) => c.id === chapter);
    if (match?.url && typeof hash === "string" && /^#[a-z][a-z0-9-]*(\/[a-z][a-z0-9-]*)?$/.test(hash)) {
      return { title: match.title, href: match.url + hash };
    }
  } catch {
    // A first visit and an unreadable saved entry both start at the beginning.
  }
  return null;
}
