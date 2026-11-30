import React, { useState } from 'react';

const CopyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>
);

const SolvedPyqCard = ({
  pyq,
  isExpanded,
  onToggleExpand,
  isAdmin = false,
  onEdit,
  onDelete
}) => {
  const [copyFeedback, setCopyFeedback] = useState('');

  const handleCopySolution = async () => {
    if (!pyq?.solution) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pyq.solution);
        setCopyFeedback('copied');
      } else {
        setCopyFeedback('failed');
      }
    } catch (error) {
      console.error('Error copying solved PYQ solution:', error);
      setCopyFeedback('failed');
    } finally {
      window.setTimeout(() => setCopyFeedback(''), 1600);
    }
  };

  return (
    <article
      className={`pdf-result-card-row solution-result-card solved-pyq-card ${isExpanded ? 'expanded' : ''}`}
    >
      {/* Section 1: Course, Subject, Year + Admin Edit/Delete */}
      <div className="solution-section solution-section-meta">
        <div className="solution-meta-left">
          {pyq.course && <span className="pdf-card-course">{pyq.course}</span>}
          {pyq.subject && <span className="pdf-card-subject">{pyq.subject}</span>}
          {pyq.year && <span className="solved-pyq-year-pill">{pyq.year}</span>}
        </div>
        {isAdmin && (
          <div className="solution-meta-actions">
            {onEdit && (
              <button
                type="button"
                className="pdf-edit-btn"
                onClick={() => onEdit(pyq)}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="pdf-edit-btn solution-delete-btn"
                onClick={() => onDelete(pyq)}
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      <hr className="solution-section-divider" />

      {/* Section 2: Text-based Question */}
      <div className="solution-section solution-section-details">
        <span className="solved-pyq-section-label">Question</span>
        <p className="solved-pyq-question-text">{pyq.question}</p>
      </div>

      <hr className="solution-section-divider" />

      {/* Section 3: View/Hide Solution button */}
      <div className="solution-section solution-section-action">
        <button
          type="button"
          className="pdf-card-open-row solution-toggle-btn"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
        >
          {isExpanded ? 'Hide Solution' : 'View Solution'}
        </button>
      </div>

      {/* Expanded inline Solution panel */}
      <div className="solution-inline-panel" aria-hidden={!isExpanded}>
        <div className="solution-inline-content">
          <div className="solved-pyq-solution-box">
            <div className="solved-pyq-solution-header">
              <span className="solved-pyq-section-label">Solution</span>
              <button
                type="button"
                className="solved-pyq-copy-btn"
                onClick={handleCopySolution}
                disabled={!pyq.solution}
                aria-label={copyFeedback === 'copied' ? 'Copied solution' : 'Copy solution'}
              >
                <CopyIcon />
                <span>
                  {copyFeedback === 'copied'
                    ? 'Copied'
                    : copyFeedback === 'failed'
                    ? 'Unavailable'
                    : 'Copy'}
                </span>
              </button>
            </div>
            <div className="solved-pyq-solution-text">
              {pyq.solution || 'No solution text available yet.'}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export default SolvedPyqCard;
