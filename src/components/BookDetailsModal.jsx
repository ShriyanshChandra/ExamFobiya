import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import 'react-quill-new/dist/quill.core.css';
import MissingImageFallback from './MissingImageFallback';
import { isMissingImageUrl, optimizeBookImageUrl } from '../utils/imageUtils';
import './BookDetailsModal.css';

const BookDetailsModal = ({ book, onClose }) => {
    const rawImage = isMissingImageUrl(book?.image) ? '' : book.image.trim();
    const optimizedImage = React.useMemo(
        () => optimizeBookImageUrl(rawImage, 800),
        [rawImage]
    );
    const [imgSrc, setImgSrc] = useState(() => optimizedImage);

    useEffect(() => {
        setImgSrc(optimizedImage);
    }, [optimizedImage]);

    // Prevent body/html scroll when modal is open
    useEffect(() => {
        // Save original styles
        const originalBodyStyle = window.getComputedStyle(document.body).overflow;
        const originalHtmlStyle = window.getComputedStyle(document.documentElement).overflow;

        // Lock both
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';

        return () => {
            // Restore both
            document.body.style.overflow = originalBodyStyle;
            document.documentElement.style.overflow = originalHtmlStyle;
        };
    }, []);

    if (!book) return null;

    return ReactDOM.createPortal(
        <div className="book-details-modal-overlay" onClick={onClose}>
            <div className="book-details-modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={onClose}>×</button>

                <div className="modal-body">
                    {/* Left Section - Book Image and Title */}
                    <div className="modal-left-section">
                        {imgSrc ? (
                            <img
                                src={imgSrc}
                                alt={book.title}
                                className="modal-book-image"
                                referrerPolicy="no-referrer"
                                onError={() => {
                                    setImgSrc((currentSrc) => {
                                        if (rawImage && currentSrc && currentSrc !== rawImage) {
                                            return rawImage;
                                        }
                                        return '';
                                    });
                                }}
                            />
                        ) : (
                            <MissingImageFallback
                                label={`${book.title} cover unavailable`}
                                className="modal-book-image-fallback"
                            />
                        )}
                        <h3 className="modal-book-title">{book.title}</h3>

                    </div>

                    {/* Right Section - Topics Covered */}
                    <div className="modal-right-section">
                        <h2 className="topics-heading">Topics Covered</h2>
                        <div className="topics-list-container">
                            <div className="topics-content">
                                {renderTopics(book.contents, book.syllabusPageNumbers)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

// Helper to render topics (supports both legacy text and new HTML)
const hasVisiblePageNumbers = (pageNumbers) => (
    Array.isArray(pageNumbers) && pageNumbers.some(pageNumber => String(pageNumber || '').trim())
);

const renderTopicRowsWithPages = (topics, pageNumbers) => (
    <div className="syllabus-topic-page-list">
        {topics.map((topic, index) => (
            <div className="syllabus-topic-page-row" key={`${index}-${topic}`}>
                <span className="syllabus-topic-text">{topic || ' '}</span>
                <span className="syllabus-topic-page-leader" aria-hidden="true"></span>
                <span className="syllabus-topic-page-number">
                    {pageNumbers[index] ?? ''}
                </span>
            </div>
        ))}
    </div>
);

const renderTopics = (contents, pageNumbers = []) => {
    if (!contents) return <p>No specific topics listed.</p>;

    // Check if contents are array (legacy data support)
    if (Array.isArray(contents)) {
        if (hasVisiblePageNumbers(pageNumbers)) {
            return renderTopicRowsWithPages(contents, pageNumbers);
        }

        return <ul>{contents.map((t, i) => <li key={i}>{t}</li>)}</ul>;
    }

    // Check if contents contain HTML tags (heuristic)
    const hasHtml = /<[a-z][\s\S]*>/i.test(contents);

    if (hasHtml) {
        return (
            <div
                className="rich-text-content ql-editor"
                dangerouslySetInnerHTML={{ __html: contents }}
            />
        );
    }

    // Fallback for plain text: preserve textarea line breaks exactly.
    if (hasVisiblePageNumbers(pageNumbers)) {
        return renderTopicRowsWithPages(String(contents).split('\n'), pageNumbers);
    }

    return (
        <div className="rich-text-content syllabus-plain-text">
            {contents}
        </div>
    );
};

export default BookDetailsModal;
