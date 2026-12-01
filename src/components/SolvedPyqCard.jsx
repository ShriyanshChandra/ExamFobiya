import React from 'react';

const SolvedPyqCard = ({
  pyq,
  isExpanded,
  onToggleExpand,
  isAdmin = false,
  onEdit,
  onDelete
}) => {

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
