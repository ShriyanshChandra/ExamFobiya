import React, { useMemo, useState, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { useBooks } from "../context/BookContext";
import { useAuth } from "../context/AuthContext";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import useSEO from "../utils/useSEO";
import "./Books.css";

const RemoveBookModal = React.lazy(() => import("../components/RemoveBookModal"));

function Books() {
  const { books, removeBook, updateBook, loading, error } = useBooks();
  const { user } = useAuth();
  const location = useLocation();

  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [bookToRemove, setBookToRemove] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(location.state?.category || "All");
  const [selectedSemester, setSelectedSemester] = useState(location.state?.semester || "All");
  const [searchTerm, setSearchTerm] = useState(location.state?.search || "");
  const [sortBy, setSortBy] = useState("title-asc");
  const [hasSolutionsOnly, setHasSolutionsOnly] = useState(false);

  const categories = ["All", "BCA", "DCA", "PGDCA"];
  const semesters = ["All", "BCA 1st Semester", "BCA 2nd Semester", "BCA 3rd Semester", "BCA 4th Semester", "BCA 5th Semester", "BCA 6th Semester", "BCA 7th Semester", "BCA 8th Semester"];
  const canAddBook = user && user.role === "admin";

  useSEO({
    title: 'Browse BCA, DCA & PGDCA Textbooks & Guides',
    description: 'Browse and discover BCA, DCA, and PGDCA textbooks. Filter by course, semester, and search by title or category.',
    path: '/books'
  });

  const filteredBooks = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const visibleBooks = books.filter((book) => {
      const matchesCategory = selectedCategory === "All" || book.category === selectedCategory;
      const matchesSemester =
        selectedCategory !== "BCA" ||
        selectedSemester === "All" ||
        book.semester === selectedSemester;
      const matchesSearch =
        !normalizedSearch ||
        book.title?.toLowerCase().includes(normalizedSearch) ||
        book.category?.toLowerCase().includes(normalizedSearch);

      const hasSol = Boolean(
        book.hasProgrammingSolution ||
        (Array.isArray(book.programmingSolutions) && book.programmingSolutions.length > 0) ||
        (book.programmingSolution && Object.keys(book.programmingSolution).length > 0)
      );
      const matchesSolution = !hasSolutionsOnly || hasSol;

      return matchesCategory && matchesSemester && matchesSearch && matchesSolution;
    });

    return visibleBooks.sort((a, b) => {
      // When there's a search term, prioritize exact category matches over partial ones
      if (normalizedSearch) {
        const aExact = a.category?.toLowerCase() === normalizedSearch ? 0 : 1;
        const bExact = b.category?.toLowerCase() === normalizedSearch ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
      }

      if (sortBy === "title-desc") {
        return b.title.localeCompare(a.title);
      }

      if (sortBy === "category") {
        return (a.category || "").localeCompare(b.category || "") || a.title.localeCompare(b.title);
      }

      return a.title.localeCompare(b.title);
    });
  }, [books, searchTerm, selectedCategory, selectedSemester, sortBy, hasSolutionsOnly]);

  const handleRemoveClick = useCallback((book) => {
    setBookToRemove(book);
    setIsRemoveModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsRemoveModalOpen(false);
  }, []);

  const handleConfirmRemove = ({ bookId, sectionsToRemove, removeFromAll }) => {
    if (removeFromAll) {
      removeBook(bookId);
    } else if (sectionsToRemove && sectionsToRemove.length > 0) {
      const book = books.find((item) => item.id === bookId);
      if (book) {
        const currentSections = book.sections || [];
        const updatedSections = currentSections.filter((section) => !sectionsToRemove.includes(section));
        updateBook(bookId, { sections: updatedSections });
      }
    }

    setIsRemoveModalOpen(false);
    setBookToRemove(null);
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    setSelectedSemester("All"); // reset semester whenever category changes
  };

  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedSemester("All");
    setHasSolutionsOnly(false);
    setSearchTerm("");
    setSortBy("title-asc");
  };

  return (
    <div className="books-page">
      <div className="books-content container">
        <div className="books-hero">
          <div className="books-hero-copy">
            <span className="books-eyebrow">Library</span>
            <h1>Browse BCA, DCA & PGDCA Books</h1>
            <p className="books-subtitle">
              Explore curated textbooks, syllabus guides, and semester study materials for BCA, DCA, and PGDCA courses.
            </p>
          </div>

          {canAddBook && (
            <div className="add-book-action">
              <Link to="/add-book" className="add-book-btn">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="add-book-icon"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                <span>Add New Book</span>
              </Link>
            </div>
          )}
        </div>

        <div className="books-toolbar">
          <div className="books-toolbar-top">
            <div className="results-summary">
              {loading ? (
                <span>Loading books...</span>
              ) : (
                <>
                  <strong>{filteredBooks.length}</strong> {filteredBooks.length === 1 ? "book" : "books"} available
                </>
              )}
            </div>

            <div className="books-toolbar-filters">
              <label className="books-sort" htmlFor="books-sort-select">
                <span>Sort by</span>
                <select id="books-sort-select" name="sortBy" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="title-asc">Title A-Z</option>
                  <option value="title-desc">Title Z-A</option>
                  <option value="category">Category</option>
                </select>
              </label>
            </div>
          </div>

          <div className="books-toolbar-main">
            <label className="books-search" htmlFor="books-search-input">
              <span>Search</span>
              <input
                id="books-search-input"
                name="search"
                type="search"
                placeholder="Search by title or category"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="category-filter-container">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => { handleCategorySelect(category); setHasSolutionsOnly(false); }}
              className={`category-chip ${!hasSolutionsOnly && selectedCategory === category ? "active" : ""}`}
            >
              {category}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setHasSolutionsOnly((prev) => !prev)}
            className={`category-chip ${hasSolutionsOnly ? "active" : ""}`}
          >
            Programming Solutions
          </button>
        </div>

        {selectedCategory === "BCA" && (
          <div className="semester-filter-container">
            <span className="semester-filter-label">Semester</span>
            <div className="semester-chips">
              {semesters.map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSelectedSemester(sem)}
                  className={`semester-chip ${selectedSemester === sem ? "active" : ""}`}
                >
                  {sem === "All" ? "All Semesters" : sem.replace("BCA ", "")}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="books-loading-wrapper" style={{ minHeight: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader text="Loading library..." size={150} />
          </div>
        ) : filteredBooks.length > 0 ? (
          <div className="books-grid">
            {filteredBooks.map((book, index) => (
              <BookCard
                key={book.id}
                book={book}
                index={index}
                canEdit={canAddBook}
                onRemove={handleRemoveClick}
              />
            ))}
          </div>
        ) : error && books.length === 0 ? (
          <div className="books-empty-state" data-nosnippet="true">
            <p className="books-empty-title">Unable to load books right now.</p>
            <p>
              Please check your connection or refresh the page to browse the full library.
            </p>
          </div>
        ) : (
          <div className="books-empty-state" data-nosnippet="true">
            <p className="books-empty-title">No books match this view yet.</p>
            <p>
              Try another category or clear the search to explore the full library again.
            </p>
            <button type="button" className="reset-filters-btn" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        )}
      </div>

      {isRemoveModalOpen && (
        <React.Suspense fallback={null}>
          <RemoveBookModal
            book={bookToRemove}
            onClose={handleCloseModal}
            onConfirm={handleConfirmRemove}
          />
        </React.Suspense>
      )}
    </div>
  );
}

export default Books;
