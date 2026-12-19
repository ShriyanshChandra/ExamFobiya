import React, { useCallback, useEffect, useRef, useState } from 'react';
import SolvedPyqContent from './SolvedPyqContent';
import {
  extractSolvedPyqYears,
  normalizeUniversityName
} from '../utils/solvedPyqUtils';
import {
  PROTECTED_INTERACTION_HANDLERS,
  useTamperGuard,
  verifyMaskIntegrity
} from '../utils/contentProtection';

const SolvedPyqCard = ({
  pyq,
  isExpanded = false,
  onToggleExpand,
  alwaysShowSolution = false,
  unified = false,
  showMeta = false,
  onMediaChange: externalOnMediaChange,
  isAdmin = false,
  onEdit,
  onDelete
}) => {
  const [isTampered, setIsTampered] = useState(false);
  const [mediaRevision, setMediaRevision] = useState(0);
  const questionAreaRef = useRef(null);
  const questionMaskRef = useRef(null);
  const solutionAreaRef = useRef(null);
  const solutionMaskRef = useRef(null);

  useEffect(() => {
    if (isAdmin) {
      setIsTampered(false);
    }
  }, [isAdmin]);

  const handleMediaChange = useCallback(() => {
    setMediaRevision((rev) => rev + 1);
  }, []);

  const isProtected = !unified && !isAdmin && !isTampered;
  const pyqYears = extractSolvedPyqYears(pyq);
  const universityName = normalizeUniversityName(pyq.university);
  const shouldCheckSolutionGeometry = alwaysShowSolution || isExpanded;

  const runIntegrityCheck = useTamperGuard({
    enabled: isProtected,
    observeRefs: [questionAreaRef, solutionAreaRef],
    resetKey: `${pyq.id || ''}:${pyq.question || ''}:${pyq.solution || ''}:${mediaRevision}`,
    integrityChecks: [
      () =>
        verifyMaskIntegrity(questionAreaRef.current, questionMaskRef.current, {
          expectedCoverage: 'full',
          requireUserSelectNone: true
        }),
      () => {
        if (!shouldCheckSolutionGeometry) return true;
        return verifyMaskIntegrity(solutionAreaRef.current, solutionMaskRef.current, {
          expectedCoverage: 'full',
          requireUserSelectNone: true
        });
      }
    ],
    onTamper: () => setIsTampered(true)
  });

  const interactionHandlers = isProtected
    ? {
        ...PROTECTED_INTERACTION_HANDLERS,
        onPointerDown: runIntegrityCheck
      }
    : {};

  const renderTamperNotice = () => (
    <div className="solved-pyq-tamper-notice" role="status">
      Content hidden due to inspection or page modification. Refresh the page to restore view.
    </div>
  );

  const solutionContent = (
    <div
      ref={solutionAreaRef}
      className={`solved-pyq-solution-box${isProtected ? ' solved-pyq-protected-area' : ''}`}
      {...interactionHandlers}
    >
      <div className="solved-pyq-solution-header">
        <span className="solved-pyq-section-label">Answer</span>
      </div>
      {isTampered && !isAdmin ? (
        renderTamperNotice()
      ) : (
        <>
          <div className="solved-pyq-solution-text">
            {pyq.solution ? (
              <SolvedPyqContent content={pyq.solution} onMediaChange={handleMediaChange} />
            ) : (
              'No answer text available yet.'
            )}
          </div>
          {!isAdmin && (
            <div
              ref={solutionMaskRef}
              className="solved-pyq-content-mask"
              aria-hidden="true"
              {...interactionHandlers}
            />
          )}
        </>
      )}
    </div>
  );

  if (unified) {
    const hasMetaLeft = Boolean(showMeta && (pyq.course || universityName || pyq.subject));
    const hasAdminActions = Boolean(isAdmin && (onEdit || onDelete));

    return (
      <article className="solved-pyq-qa-block">
        {(hasMetaLeft || hasAdminActions) && (
          <div className="solved-pyq-qa-meta">
            <div className="solved-pyq-qa-meta-left">
              {showMeta && pyq.course && (
                <span className="pdf-card-course">{pyq.course}</span>
              )}
              {showMeta && universityName && (
                <span className="solved-pyq-uni-pill">{universityName}</span>
              )}
              {showMeta && pyq.subject && (
                <span className="solved-pyq-meta-subject">{pyq.subject}</span>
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

        <div className="solved-pyq-qa-question">
          <div className="solved-pyq-question-header">
            <span className="solved-pyq-section-label">Question</span>
            {pyqYears.length > 0 && (
              <div className="solved-pyq-question-years">
                {pyqYears.map((year) => (
                  <span key={year} className="solved-pyq-year-pill">
                    {year}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="solved-pyq-question-text">
            <SolvedPyqContent content={pyq.question} onMediaChange={externalOnMediaChange} />
          </div>
        </div>

        <div className="solved-pyq-qa-answer">
          <span className="solved-pyq-section-label">Answer</span>
          <div className="solved-pyq-solution-text">
            {pyq.solution ? (
              <SolvedPyqContent content={pyq.solution} onMediaChange={externalOnMediaChange} />
            ) : (
              'No answer text available yet.'
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`pdf-result-card-row solution-result-card solved-pyq-card ${alwaysShowSolution ? 'solved-pyq-card-direct' : isExpanded ? 'expanded' : ''
        }`}
    >
      {/* Section 1: Course, Subject, Year + Admin Edit/Delete */}
      <div className="solution-section solution-section-meta">
        <div className="solution-meta-left">
          {pyq.course && <span className="pdf-card-course">{pyq.course}</span>}
          {pyq.subject && <span className="pdf-card-subject">{pyq.subject}</span>}
          {pyqYears.map((year) => (
            <span key={year} className="solved-pyq-year-pill">{year}</span>
          ))}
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

      {/* Section 2: Text & Inline Images Question */}
      <div
        ref={questionAreaRef}
        className={`solution-section solution-section-details${isProtected ? ' solved-pyq-protected-area' : ''}`}
        {...interactionHandlers}
      >
        <span className="solved-pyq-section-label">Question</span>
        {isTampered && !isAdmin ? (
          renderTamperNotice()
        ) : (
          <>
            <div className="solved-pyq-question-text">
              <SolvedPyqContent content={pyq.question} onMediaChange={handleMediaChange} />
            </div>
            {!isAdmin && (
              <div
                ref={questionMaskRef}
                className="solved-pyq-content-mask"
                aria-hidden="true"
                {...interactionHandlers}
              />
            )}
          </>
        )}
      </div>

      <hr className="solution-section-divider" />

      {alwaysShowSolution ? (
        <div className="solution-section solved-pyq-direct-solution">
          {solutionContent}
        </div>
      ) : (
        <>
          {/* Section 3: View/Hide Answer button */}
          <div className="solution-section solution-section-action">
            <button
              type="button"
              className="pdf-card-open-row solution-toggle-btn"
              onClick={onToggleExpand}
              aria-expanded={isExpanded}
            >
              {isExpanded ? 'Hide Answer' : 'View Answer'}
            </button>
          </div>

          {/* Expanded inline Solution panel */}
          <div className="solution-inline-panel" aria-hidden={!isExpanded}>
            <div className="solution-inline-content">
              {solutionContent}
            </div>
          </div>
        </>
      )}
    </article>
  );
};

export default SolvedPyqCard;
