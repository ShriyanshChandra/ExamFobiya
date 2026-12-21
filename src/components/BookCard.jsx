import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CodeXmlIcon from './CodeXmlIcon';
import MissingImageFallback from './MissingImageFallback';
import { isMissingImageUrl, optimizeBookImageUrl } from '../utils/imageUtils';
import './BookCard.css';

const BookDetailsModal = React.lazy(() => import('./BookDetailsModal'));

const BookCard = React.memo(({ book, index = 0, canEdit, onRemove, isMarquee = false, isDuplicate = false }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const navigate = useNavigate();

    const rawImage = isMissingImageUrl(book.image) ? '' : book.image.trim();
    const optimizedImage = React.useMemo(
        () => optimizeBookImageUrl(rawImage, 400),
        [rawImage]
    );
    const [imgSrc, setImgSrc] = useState(() => optimizedImage);

    useEffect(() => {
        setImgSrc(optimizedImage);
    }, [optimizedImage]);

    const openDetails = useCallback(() => setIsModalOpen(true), []);
    const closeDetails = useCallback(() => setIsModalOpen(false), []);

    const handleCardKeyDown = useCallback((event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openDetails();
        }
    }, [openDetails]);

    const handleImageError = useCallback(() => {
        setImgSrc((currentSrc) => {
            if (rawImage && currentSrc && currentSrc !== rawImage) {
                return rawImage;
            }
            return '';
        });
    }, [rawImage]);

    const handleCardMouseEnter = useCallback((e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            const relX = e.clientX - rect.left;
            const relY = e.clientY - rect.top;

            const distLeft = relX;
            const distRight = rect.width - relX;
            const distTop = relY;
            const distBottom = rect.height - relY;

            const minDist = Math.min(distLeft, distRight, distTop, distBottom);

            let edgeX = (relX / rect.width) * 100;
            let edgeY = (relY / rect.height) * 100;

            if (minDist === distLeft) edgeX = 0;
            else if (minDist === distRight) edgeX = 100;
            else if (minDist === distTop) edgeY = 0;
            else if (minDist === distBottom) edgeY = 100;

            e.currentTarget.style.setProperty('--card-mouse-x', `${edgeX}%`);
            e.currentTarget.style.setProperty('--card-mouse-y', `${edgeY}%`);
        }
    }, []);

    const hasProgrammingSolution = Boolean(
        book.hasProgrammingSolution ||
        (Array.isArray(book.programmingSolutions) && book.programmingSolutions.length > 0) ||
        (book.programmingSolution && Object.keys(book.programmingSolution).length > 0)
    );

    const cardDelay = !isMarquee ? `${Math.min(index * 25, 220)}ms` : undefined;
    const eagerLoad = isMarquee || index < 5;

    return (
        <>
            <div
                className={`book-card ${isMarquee ? 'is-marquee' : 'book-card--reveal'}`}
                style={cardDelay ? { animationDelay: cardDelay } : undefined}
                role="button"
                tabIndex={isDuplicate ? -1 : 0}
                aria-hidden={isDuplicate ? true : undefined}
                onClick={openDetails}
                onKeyDown={handleCardKeyDown}
                onMouseEnter={handleCardMouseEnter}
            >
                {hasProgrammingSolution && (
                    <button
                        type="button"
                        className="book-code-btn"
                        tabIndex={isDuplicate ? -1 : undefined}
                        onClick={(e) => {
                            e.stopPropagation();
                            navigate('/programming-solutions', { 
                                state: { 
                                    categoryFilter: book.category,
                                    subjectFilter: book.title 
                                } 
                            });
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                        aria-label={`Programming solutions for ${book.title}`}
                        title="Programming Solutions"
                    >
                        <CodeXmlIcon size="1.35rem" />
                    </button>
                )}
                {imgSrc ? (
                    <img
                        src={imgSrc}
                        alt={book.title}
                        width={196}
                        height={300}
                        className="book-img"
                        loading={eagerLoad ? "eager" : "lazy"}
                        fetchPriority={!isDuplicate && index < 3 ? "high" : undefined}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={handleImageError}
                    />
                ) : (
                    <MissingImageFallback
                        label={`${book.title} cover unavailable`}
                        className="book-img-fallback"
                    />
                )}
                <div className="book-content">
                    <div className="book-card-meta-row">
                        {book.category && (
                            <span className="book-category-badge">{book.category}</span>
                        )}
                    </div>
                    <h3 className="book-card-title">{book.title}</h3>
                    <div className="book-card-btns">

                        <div className="book-card-primary-btns">
                            <button
                                className="action-btn questions-btn"
                                tabIndex={isDuplicate ? -1 : undefined}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate('/questions', { 
                                        state: { 
                                            initialSearch: book.title,
                                            categoryFilter: book.category
                                        } 
                                    });
                                }}
                            >
                                Questions
                            </button>
                            <button
                                className="action-btn syllabus-btn"
                                tabIndex={isDuplicate ? -1 : undefined}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openDetails();
                                }}
                            >
                                Syllabus
                            </button>
                        </div>
                    </div>
                </div>

                {/* Admin edit/remove buttons */}
                {canEdit && (
                    <div className="book-actions admin-actions-row" onClick={(e) => e.stopPropagation()}>
                        <Link
                            to={`/edit-book/${book.id}`}
                            state={{ book }}
                            className="action-btn edit-btn"
                        >
                            Edit
                        </Link>
                        <button onClick={() => onRemove(book)} className="action-btn remove-btn">Remove</button>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <Suspense fallback={null}>
                    <BookDetailsModal book={book} onClose={closeDetails} />
                </Suspense>
            )}
        </>
    );
});

BookCard.displayName = 'BookCard';

export default BookCard;
