import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate } from 'react-router-dom';
import 'react-quill-new/dist/quill.core.css';
import MissingImageFallback from '../../components/MissingImageFallback';
import CodeXmlIcon from '../../components/CodeXmlIcon';
import { isMissingImageUrl, optimizeBookImageUrl } from '../../utils/imageUtils';
import useRedesignBookmarks from './useRedesignBookmarks';
import { RedesignShareButton, getBookShareUrl } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './redesignTokens.css';
import './RedesignSyllabusModal.css';

const hasVisiblePageNumbers = (pageNumbers) =>
  Array.isArray(pageNumbers) && pageNumbers.some((p) => String(p || '').trim());

const extractPlainTopicLines = (contents) => {
  if (!contents) return [];
  if (Array.isArray(contents)) return contents.map((item) => String(item ?? ''));
  return String(contents).split('\n');
};

const RedesignSyllabusModal = ({ book, metaLabel = '', onClose }) => {
  const navigate = useNavigate();
  const [topicQuery, setTopicQuery] = useState('');
  const { isBookmarked, toggleBookmark } = useRedesignBookmarks();
  const bookId = book?.id ? String(book.id) : '';
  const isSaved = Boolean(bookId && isBookmarked('books', bookId));

  const rawImage = isMissingImageUrl(book?.image) ? '' : book.image.trim();
  const optimizedImage = useMemo(() => optimizeBookImageUrl(rawImage, 800), [rawImage]);
  const [imgSrc, setImgSrc] = useState(() => optimizedImage);

  useEffect(() => {
    setImgSrc(optimizedImage);
  }, [optimizedImage]);

  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const hasProgrammingSolution = Boolean(
    book?.hasProgrammingSolution ||
      (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) ||
      (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0)
  );

  const isHtmlContent = useMemo(
    () => typeof book?.contents === 'string' && /<[a-z][\s\S]*>/i.test(book.contents),
    [book?.contents]
  );

  const filteredRows = useMemo(() => {
    if (!book?.contents || isHtmlContent) return [];
    const lines = extractPlainTopicLines(book.contents);
    const pages = Array.isArray(book.syllabusPageNumbers) ? book.syllabusPageNumbers : [];
    const q = topicQuery.trim().toLowerCase();

    return lines
      .map((text, index) => ({ text, page: pages[index] ?? '', key: `${index}-${text}` }))
      .filter((row) => (!q ? true : row.text.toLowerCase().includes(q)));
  }, [book?.contents, book?.syllabusPageNumbers, isHtmlContent, topicQuery]);

  const filteredHtml = useMemo(() => {
    if (!isHtmlContent) return '';
    const q = topicQuery.trim().toLowerCase();
    if (!q || typeof DOMParser === 'undefined') return book.contents;

    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${book.contents}</div>`, 'text/html');
    const wrapper = doc.body.firstElementChild;
    if (!wrapper) return book.contents;

    const blocks = Array.from(wrapper.querySelectorAll('li, p, h1, h2, h3, h4'));
    blocks.forEach((el) => {
      if (el.tagName === 'LI') {
        const text = (el.textContent || '').toLowerCase();
        if (!text.includes(q)) {
          el.style.display = 'none';
        }
      } else if (el.children.length === 0 || el.tagName === 'P') {
        const text = (el.textContent || '').toLowerCase();
        if (!text.includes(q)) {
          el.style.display = 'none';
        }
      }
    });
    return wrapper.innerHTML;
  }, [book?.contents, isHtmlContent, topicQuery]);

  if (!book) return null;

  const resolvedMetaLabel = metaLabel || book.category || '';
  const showPages = !isHtmlContent && hasVisiblePageNumbers(book.syllabusPageNumbers);

  return ReactDOM.createPortal(
    <div className="ef-redesign-root ef-modal-portal-host">
      <div
        className="ef-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ef-syllabus-modal-title"
        onClick={onClose}
      >
        <div className="ef-modal-panel" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="ef-modal-close"
            onClick={onClose}
            aria-label="Close syllabus modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div className="ef-modal-layout">
            <aside className="ef-modal-aside">
              <div className="ef-modal-cover-box">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={book.title}
                    className="ef-modal-cover-img"
                    referrerPolicy="no-referrer"
                    onError={() => {
                      setImgSrc((current) =>
                        rawImage && current && current !== rawImage ? rawImage : ''
                      );
                    }}
                  />
                ) : (
                  <MissingImageFallback
                    label={`${book.title} cover unavailable`}
                    className="ef-modal-cover-fallback"
                  />
                )}
              </div>

              {resolvedMetaLabel && (
                <span className="ef-pill ef-pill-accent">{resolvedMetaLabel}</span>
              )}

              <h3 id="ef-syllabus-modal-title" className="ef-modal-book-title">
                {book.title}
              </h3>

              <div className="ef-modal-aside-actions">
                {bookId && (
                  <>
                    <button
                      type="button"
                      className={`ef-btn ${isSaved ? 'ef-btn-primary' : 'ef-btn-outline'}`}
                      onClick={() => toggleBookmark('books', bookId)}
                      aria-pressed={isSaved}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                      </svg>
                      <span>{isSaved ? 'Saved in Bookmarks' : 'Bookmark Book'}</span>
                    </button>
                    <RedesignShareButton
                      url={getBookShareUrl(bookId)}
                      shareKey={`modal-book:${bookId}`}
                      label="Share Book"
                      ariaLabel={`Share link to ${book.title}`}
                      className="ef-btn ef-btn-outline ef-share-btn"
                      iconSize={16}
                    />
                  </>
                )}
                <button
                  type="button"
                  className="ef-btn ef-btn-primary"
                  onClick={() => {
                    onClose();
                    navigate(REDESIGN_ROUTES.questions, {
                      state: {
                        initialSearch: book.title,
                        categoryFilter: book.category,
                      },
                    });
                  }}
                >
                  Open Question Papers
                </button>
                {hasProgrammingSolution && (
                  <button
                    type="button"
                    className="ef-btn ef-btn-outline"
                    onClick={() => {
                      onClose();
                      navigate(REDESIGN_ROUTES.programmingSolutions, {
                        state: {
                          categoryFilter: book.category,
                          subjectFilter: book.title,
                        },
                      });
                    }}
                  >
                    <CodeXmlIcon size="1rem" />
                    <span>View Code Solutions</span>
                  </button>
                )}
              </div>
            </aside>

            <section className="ef-modal-content-pane">
              <div className="ef-modal-content-head">
                <div>
                  <span className="ef-modal-eyebrow">Syllabus &amp; Index</span>
                  <h2 className="ef-modal-heading">Topics Covered</h2>
                </div>

                {book.contents && (
                  <label className="ef-modal-filter-box">
                    <span className="sr-only">Filter syllabus topics</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      id="ef-syllabus-topic-filter"
                      name="topicFilter"
                      type="search"
                      value={topicQuery}
                      onChange={(event) => setTopicQuery(event.target.value)}
                      placeholder="Filter topics..."
                    />
                  </label>
                )}
              </div>

              <div className="ef-modal-topics-scroll">
                {!book.contents ? (
                  <p className="ef-modal-empty">No syllabus topics have been added for this book yet.</p>
                ) : isHtmlContent ? (
                  <div
                    className="ef-modal-richtext ql-editor"
                    dangerouslySetInnerHTML={{ __html: filteredHtml }}
                  />
                ) : filteredRows.length === 0 ? (
                  <p className="ef-modal-empty">No topics match "{topicQuery}".</p>
                ) : showPages ? (
                  <div className="ef-modal-topic-list">
                    {filteredRows.map((row) => (
                      <div className="ef-modal-topic-row" key={row.key}>
                        <span className="ef-modal-topic-label">{row.text || ' '}</span>
                        <span className="ef-modal-topic-leader" aria-hidden="true" />
                        <span className="ef-modal-topic-page">{row.page}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="ef-modal-plain-list">
                    {filteredRows.map((row) =>
                      row.text.trim() ? <li key={row.key}>{row.text}</li> : null
                    )}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default RedesignSyllabusModal;
