import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import CodeXmlIcon from '../../components/CodeXmlIcon';
import MissingImageFallback from '../../components/MissingImageFallback';
import { isMissingImageUrl, optimizeBookImageUrl } from '../../utils/imageUtils';
import RedesignSyllabusModal from './RedesignSyllabusModal';
import useRedesignBookmarks from './useRedesignBookmarks';
import { RedesignShareButton, getBookShareUrl } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignBookCard.css';

export const formatBookMetaLabel = (book, { verbose = false } = {}) => {
  const category = String(book?.category || '').trim();
  const rawSem = String(book?.semester || '').trim();

  if (!rawSem) return category;

  const numMatch = rawSem.match(/\b([1-8])(?:st|nd|rd|th)?\b/i);
  const semLabel = numMatch
    ? (verbose ? `Semester ${numMatch[1]}` : `Sem ${numMatch[1]}`)
    : rawSem.replace(category ? new RegExp(`^${category}\\s*`, 'i') : /^$/, '').trim();

  if (!semLabel) return category;
  if (!category) return semLabel;
  if (semLabel.toLowerCase().includes(category.toLowerCase())) return semLabel;
  return `${category} · ${semLabel}`;
};

const RedesignBookCard = React.memo(({ book }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();
  const { isBookmarked, toggleBookmark } = useRedesignBookmarks();
  const bookId = book?.id ? String(book.id) : '';
  const isSaved = Boolean(bookId && isBookmarked('books', bookId));

  const rawImage = isMissingImageUrl(book?.image) ? '' : book.image.trim();
  const optimizedImage = useMemo(() => optimizeBookImageUrl(rawImage, 400), [rawImage]);
  const [imgSrc, setImgSrc] = useState(() => optimizedImage);

  useEffect(() => {
    setImgSrc(optimizedImage);
  }, [optimizedImage]);

  const hasProgrammingSolution = Boolean(
    book?.hasProgrammingSolution ||
      (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) ||
      (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0)
  );

  const openSyllabus = useCallback(() => setIsModalOpen(true), []);
  const closeSyllabus = useCallback(() => setIsModalOpen(false), []);

  const handleCardKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openSyllabus();
      }
    },
    [openSyllabus]
  );

  const handleImageError = useCallback(() => {
    setImgSrc((currentSrc) => {
      if (rawImage && currentSrc && currentSrc !== rawImage) {
        return rawImage;
      }
      return '';
    });
  }, [rawImage]);

  const metaLabel = formatBookMetaLabel(book);

  return (
    <>
      <article
        className="ef-book-card"
        role="button"
        tabIndex={0}
        onClick={openSyllabus}
        onKeyDown={handleCardKeyDown}
        aria-label={`${book?.title || 'Book'} — click to view syllabus`}
      >
        <div className="ef-book-cover-frame">
          {bookId && (
            <div className="ef-book-cover-actions">
              <RedesignShareButton
                url={getBookShareUrl(bookId)}
                shareKey={`book:${bookId}`}
                ariaLabel={`Share link to ${book?.title || 'book'}`}
                iconOnly
                className="ef-book-cover-btn"
              />
              <button
                type="button"
                className={`ef-book-cover-btn ef-book-bookmark-btn${isSaved ? ' is-saved' : ''}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleBookmark('books', bookId);
                }}
                onKeyDown={(event) => event.stopPropagation()}
                aria-pressed={isSaved}
                aria-label={isSaved ? `Remove ${book?.title || 'book'} from bookmarks` : `Bookmark ${book?.title || 'book'}`}
                title={isSaved ? 'Bookmarked' : 'Bookmark book'}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </button>
            </div>
          )}
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={book.title}
              width={196}
              height={260}
              className="ef-book-cover-img"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
          ) : (
            <MissingImageFallback
              label={`${book?.title || 'Book'} cover unavailable`}
              className="ef-book-cover-fallback"
            />
          )}
        </div>

        <div className="ef-book-body">
          <div className="ef-book-meta-row">
            {metaLabel && <span className="ef-pill ef-pill-accent">{metaLabel}</span>}
            {hasProgrammingSolution && (
              <button
                type="button"
                className="ef-book-code-chip"
                title="View programming solutions"
                aria-label={`Programming solutions for ${book.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  navigate(REDESIGN_ROUTES.programmingSolutions, {
                    state: {
                      categoryFilter: book.category,
                      subjectFilter: book.title,
                    },
                  });
                }}
                onKeyDown={(event) => event.stopPropagation()}
              >
                <CodeXmlIcon size="0.95rem" />
                <span>Code</span>
              </button>
            )}
          </div>

          <h3 className="ef-book-title">{book?.title || 'Untitled Book'}</h3>

          <div className="ef-book-actions">
            <button
              type="button"
              className="ef-btn ef-btn-primary ef-btn-sm ef-book-btn-main"
              onClick={(event) => {
                event.stopPropagation();
                openSyllabus();
              }}
            >
              View Syllabus
            </button>
            <button
              type="button"
              className="ef-btn ef-btn-outline ef-btn-sm ef-book-btn-sec"
              onClick={(event) => {
                event.stopPropagation();
                navigate(REDESIGN_ROUTES.questions, {
                  state: {
                    initialSearch: book.title,
                    categoryFilter: book.category,
                  },
                });
              }}
            >
              Questions
            </button>
          </div>
        </div>
      </article>

      {isModalOpen && (
        <RedesignSyllabusModal
          book={book}
          metaLabel={formatBookMetaLabel(book, { verbose: true })}
          onClose={closeSyllabus}
        />
      )}
    </>
  );
});

RedesignBookCard.displayName = 'RedesignBookCard';

export default RedesignBookCard;
