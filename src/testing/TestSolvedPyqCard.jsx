import React from 'react';
import SolvedPyqContent from '../components/SolvedPyqContent';
import {
  extractSolvedPyqYears,
  normalizeUniversityName
} from '../utils/solvedPyqUtils';

/**
 * Unified Question + Answer block for Testing Lab Solved PYQs.
 * Renders the question and answer continuously in a single block with no question numbering.
 */
const TestSolvedPyqCard = ({
  pyq,
  isAdmin = false,
  showMeta = false,
  onEdit,
  onDelete,
  onMediaChange
}) => {
  const pyqYears = extractSolvedPyqYears(pyq);
  const universityName = normalizeUniversityName(pyq.university);
  const hasMetaLeft = Boolean(showMeta && (pyq.course || universityName || pyq.subject));
  const hasAdminActions = Boolean(isAdmin && (onEdit || onDelete));

  return (
    <article className="test-solved-pyq-qa-block">
      {(hasMetaLeft || hasAdminActions) && (
        <div className="test-solved-pyq-qa-meta">
          <div className="test-solved-pyq-qa-meta-left">
            {showMeta && pyq.course && (
              <span className="pdf-card-course">{pyq.course}</span>
            )}
            {showMeta && universityName && (
              <span className="test-solved-pyq-uni-pill">{universityName}</span>
            )}
            {showMeta && pyq.subject && (
              <span className="test-solved-pyq-meta-subject">{pyq.subject}</span>
            )}
          </div>

          {hasAdminActions && (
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
      )}

      <div className="test-solved-pyq-qa-question">
        <div className="test-solved-pyq-question-header">
          <span className="solved-pyq-section-label">Question</span>
          {pyqYears.length > 0 && (
            <div className="test-solved-pyq-question-years">
              {pyqYears.map((year) => (
                <span key={year} className="solved-pyq-year-pill">
                  {year}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="solved-pyq-question-text">
          <SolvedPyqContent content={pyq.question} onMediaChange={onMediaChange} />
        </div>
      </div>

      <div className="test-solved-pyq-qa-answer">
        <span className="solved-pyq-section-label">Answer</span>
        <div className="solved-pyq-solution-text">
          {pyq.solution ? (
            <SolvedPyqContent content={pyq.solution} onMediaChange={onMediaChange} />
          ) : (
            'No answer text available yet.'
          )}
        </div>
      </div>
    </article>
  );
};

export default TestSolvedPyqCard;
