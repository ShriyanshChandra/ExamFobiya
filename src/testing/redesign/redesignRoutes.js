/**
 * Central route map for ExamFobiya Update 3.0 preview inside Testing Lab.
 * Keeping every navigation target here ensures links across the 3.0 Navbar,
 * Footer, cards, modals, and Dashboard remain inside /testing/redesign/*.
 */
export const REDESIGN_BASE = '/testing/redesign';

export const REDESIGN_ROUTES = {
  home: REDESIGN_BASE,
  books: `${REDESIGN_BASE}/books`,
  questions: `${REDESIGN_BASE}/questions`,
  programmingSolutions: `${REDESIGN_BASE}/programming-solutions`,
  solvedPyqs: `${REDESIGN_BASE}/solved-pyqs`,
  search: `${REDESIGN_BASE}/search`,
  about: `${REDESIGN_BASE}/about`,
  wellness: `${REDESIGN_BASE}/wellness`,
  terms: `${REDESIGN_BASE}/terms`,
  privacy: `${REDESIGN_BASE}/privacy`,
  login: `${REDESIGN_BASE}/login`,
  register: `${REDESIGN_BASE}/register`,
  resetPassword: `${REDESIGN_BASE}/reset-password`,
  settings: `${REDESIGN_BASE}/settings`,
  bookmarks: `${REDESIGN_BASE}/bookmarks`,
  admin: `${REDESIGN_BASE}/admin`,
  welcome: `${REDESIGN_BASE}/welcome`,
  maintenance: `${REDESIGN_BASE}/maintenance`,
  addBook: `${REDESIGN_BASE}/add-book`,
  editBook: (id) => `${REDESIGN_BASE}/edit-book/${id}`,
  uploadQuestions: `${REDESIGN_BASE}/upload-questions`,
  editQuestionPdf: `${REDESIGN_BASE}/edit-question-pdf`,
  addProgrammingSolution: `${REDESIGN_BASE}/add-programming-solution`,
  editProgrammingSolution: (bookId, solutionId) =>
    `${REDESIGN_BASE}/edit-programming-solution/${bookId}/${solutionId}`,
};
