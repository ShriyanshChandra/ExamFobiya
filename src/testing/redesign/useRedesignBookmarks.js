import { useCallback, useEffect, useMemo, useState } from 'react';

export const BOOKMARK_STORAGE_KEYS = {
  books: 'ef_redesign_book_bookmarks',
  questions: 'ef_redesign_question_bookmarks',
  solutions: 'ef_redesign_solution_bookmarks',
  pyqs: 'ef_redesign_pyq_bookmarks',
};

const SYNC_EVENT = 'ef-redesign-bookmarks-change';
const SEEN_KEY_PREFIX = 'ef_redesign_bookmarks_seen:';
const USERNAME_SEEN_KEY_PREFIX = 'ef_redesign_username_seen:';

const readSeenFlag = (prefix, uid) => {
  if (!uid) return true;
  try {
    return window.localStorage.getItem(`${prefix}${uid}`) === '1';
  } catch {
    return false;
  }
};

const writeSeenFlag = (prefix, uid) => {
  if (!uid) return;
  try {
    window.localStorage.setItem(`${prefix}${uid}`, '1');
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage quota / restricted context errors
  }
};

export const getBookmarksSeenKey = (uid) => (uid ? `${SEEN_KEY_PREFIX}${uid}` : '');

export const hasSeenBookmarks = (uid) => readSeenFlag(SEEN_KEY_PREFIX, uid);

export const markBookmarksSeen = (uid) => writeSeenFlag(SEEN_KEY_PREFIX, uid);

export const hasSeenUsername = (uid) => readSeenFlag(USERNAME_SEEN_KEY_PREFIX, uid);

export const markUsernameSeen = (uid) => writeSeenFlag(USERNAME_SEEN_KEY_PREFIX, uid);

const readList = (key) => {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeList = (key, list) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota / restricted context errors in sandbox preview
  }
};

const readAllBookmarks = () => ({
  books: readList(BOOKMARK_STORAGE_KEYS.books),
  questions: readList(BOOKMARK_STORAGE_KEYS.questions),
  solutions: readList(BOOKMARK_STORAGE_KEYS.solutions),
  pyqs: readList(BOOKMARK_STORAGE_KEYS.pyqs),
});

/**
 * Shared localStorage bookmark store for ExamFobiya 3.0 Testing Lab preview
 * covering Books, Questions, Code Solutions, and Solved PYQs.
 */
const useRedesignBookmarks = () => {
  const [bookmarks, setBookmarks] = useState(() => readAllBookmarks());

  useEffect(() => {
    const sync = () => setBookmarks(readAllBookmarks());
    window.addEventListener('storage', sync);
    window.addEventListener(SYNC_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(SYNC_EVENT, sync);
    };
  }, []);

  const isBookmarked = useCallback(
    (section, id) => {
      if (!section || !id) return false;
      const list = bookmarks[section];
      return Array.isArray(list) && list.includes(id);
    },
    [bookmarks]
  );

  const toggleBookmark = useCallback((section, id) => {
    const key = BOOKMARK_STORAGE_KEYS[section];
    if (!key || !id) return;
    const current = readList(key);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    writeList(key, next);
    setBookmarks((prev) => ({ ...prev, [section]: next }));
    window.dispatchEvent(new Event(SYNC_EVENT));
  }, []);

  const removeBookmark = useCallback((section, id) => {
    const key = BOOKMARK_STORAGE_KEYS[section];
    if (!key || !id) return;
    const current = readList(key);
    const next = current.filter((item) => item !== id);
    writeList(key, next);
    setBookmarks((prev) => ({ ...prev, [section]: next }));
    window.dispatchEvent(new Event(SYNC_EVENT));
  }, []);

  const counts = useMemo(
    () => ({
      books: bookmarks.books.length,
      questions: bookmarks.questions.length,
      solutions: bookmarks.solutions.length,
      pyqs: bookmarks.pyqs.length,
      total:
        bookmarks.books.length +
        bookmarks.questions.length +
        bookmarks.solutions.length +
        bookmarks.pyqs.length,
    }),
    [bookmarks]
  );

  return {
    bookmarks,
    counts,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
  };
};

export default useRedesignBookmarks;
