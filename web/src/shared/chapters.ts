import { BOOKMARK, READING_PLACE, savedPlace, type Place } from "./reading.ts";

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
  motion?: { tab: string; section: string; title: Text };
  question: Text;
  task: Text;
  takeaway: Text;
  answer: Text;
  practice: string;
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

export function saveReadingPlace(chapter: string, hash: string, pin = false): boolean {
  try {
    localStorage.setItem(pin ? BOOKMARK : READING_PLACE, JSON.stringify({ chapter, hash }));
    return true;
  } catch {
    return false;
  }
}

export function clearBookmark(): boolean {
  try {
    localStorage.removeItem(BOOKMARK);
    return true;
  } catch {
    return false;
  }
}

export function storedPlace(pinnedOnly = false): Place | null {
  try {
    return savedPlace(localStorage, CHAPTERS, pinnedOnly);
  } catch {
    // Reading localStorage itself may throw on a file URL.
    return null;
  }
}

export function readingPlace(): { title: Text; href: string } | null {
  const place = storedPlace();
  const match = CHAPTERS.find((c) => c.id === place?.chapter);
  return match?.url && place ? { title: match.title, href: match.url + place.hash } : null;
}
