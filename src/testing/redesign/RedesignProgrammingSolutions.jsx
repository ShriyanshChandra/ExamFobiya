import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBooks } from '../../context/BookContext';
import DescriptionWithMath from '../../components/DescriptionWithMath';
import ConfirmationModal from '../../components/ConfirmationModal';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import useRedesignBookmarks from './useRedesignBookmarks';
import { RedesignShareButton, RedesignSharedBanner, getSolutionShareUrl } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';

const LANGUAGE_TABS = ['All', 'C', 'C#', 'C++', 'Java', 'Python'];

const normalizeSolutions = (book) => {
  if (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) {
    return book.programmingSolutions;
  }
  if (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0) {
    return [{ ...book.programmingSolution, id: 'legacy' }];
  }
  return [];
};

// Matches src/pages/ProgrammingSolutions.jsx verbatim (word-for-word)
const getRunInstructions = (language) => {
  const lang = (language || '').toLowerCase();

  const compilerMap = {
    c: { name: 'C', compiler: 'C compiler (e.g. GCC)', ext: '.c', compileCmd: 'gcc program.c -o program', runCmd: './program (or program.exe on Windows)', onlineNote: 'C compiler', vsExt: 'C/C++ by Microsoft', fileHint: 'a file named "program.c"', installHint: 'Install GCC (MinGW on Windows, Xcode Command Line Tools on macOS, or build-essential on Linux).' },
    'c++': { name: 'C++', compiler: 'C++ compiler (e.g. G++)', ext: '.cpp', compileCmd: 'g++ program.cpp -o program', runCmd: './program (or program.exe on Windows)', onlineNote: 'C++ compiler', vsExt: 'C/C++ by Microsoft', fileHint: 'a file named "program.cpp"', installHint: 'Install G++ (MinGW on Windows, Xcode Command Line Tools on macOS, or build-essential on Linux).' },
    'c#': { name: 'C#', compiler: '.NET SDK', ext: '.cs', compileCmd: 'dotnet run', runCmd: '', onlineNote: 'C# compiler', vsExt: 'C# Dev Kit by Microsoft', fileHint: 'a C# project or a file named "Program.cs"', installHint: { text: 'Install the .NET SDK from', linkText: 'dotnet.microsoft.com', linkUrl: 'https://dotnet.microsoft.com/download' } },
    java: { name: 'Java', compiler: 'Java JDK', ext: '.java', compileCmd: 'javac Main.java', runCmd: 'java Main', onlineNote: 'Java compiler', vsExt: 'Extension Pack for Java by Microsoft', fileHint: 'a file matching the public class name (e.g. "Main.java")', installHint: { text: 'Install the Java JDK from', linkText: 'oracle.com', linkUrl: 'https://www.oracle.com/java/technologies/downloads/' } },
    python: { name: 'Python', compiler: 'Python interpreter', ext: '.py', compileCmd: '', runCmd: 'python program.py (or python3 program.py on macOS/Linux)', onlineNote: 'Python compiler', vsExt: 'Python by Microsoft', fileHint: 'a file named "program.py"', installHint: { text: 'Install Python from', linkText: 'python.org', linkUrl: 'https://www.python.org/downloads/' } },
  };

  const info = compilerMap[lang] || compilerMap.java;

  const option1Steps = [
    'Go to any online compiler website.',
    `Make sure you have selected the ${info.onlineNote} from the language options.`,
    "Copy the code solution from above and paste it directly into the online compiler's editor.",
    'Click the "Run" button to execute the code.',
  ];

  const option2Steps = [
    { text: 'Download and install VS Code from here:', linkText: 'Download VS Code', linkUrl: 'https://code.visualstudio.com/' },
    `Open VS Code, go to the Extensions tab (Ctrl+Shift+X or Cmd+Shift+X on Mac) and install the "${info.vsExt}" extension.`,
    info.installHint,
    `Open a folder in VS Code and create ${info.fileHint}.`,
    'Copy the code solution from above and paste it into the file.',
  ];

  if (lang === 'python') {
    option2Steps.push(`Open the integrated terminal (Ctrl+\` or Cmd+\` on Mac) and run: ${info.runCmd}`);
  } else if (lang === 'c#') {
    option2Steps.push(`Open the integrated terminal (Ctrl+\` or Cmd+\` on Mac) and run: ${info.compileCmd}`);
  } else {
    option2Steps.push(`Open the integrated terminal (Ctrl+\` or Cmd+\` on Mac) and compile: ${info.compileCmd}`);
    if (info.runCmd) {
      option2Steps.push(`Run the compiled program: ${info.runCmd}`);
    }
  }

  const option3Steps = [];
  option3Steps.push(info.installHint);
  option3Steps.push('Open your terminal (Command Prompt, PowerShell, or Terminal).');
  option3Steps.push('Navigate to the folder containing your code file using the cd command.');
  option3Steps.push(`Create ${info.fileHint} and paste the code into it using any text editor.`);

  if (lang === 'python') {
    option3Steps.push(`Run the program: ${info.runCmd}`);
  } else if (lang === 'c#') {
    option3Steps.push('Create a new console project: dotnet new console -o MyApp');
    option3Steps.push('Navigate into the project folder: cd MyApp');
    option3Steps.push('Replace the code in Program.cs with the solution code.');
    option3Steps.push(`Run the project: ${info.compileCmd}`);
  } else {
    option3Steps.push(`Compile the code: ${info.compileCmd}`);
    if (info.runCmd) {
      option3Steps.push(`Run the compiled program: ${info.runCmd}`);
    }
  }

  return { option1Steps, option2Steps, option3Steps, langName: info.name };
};

const renderRunStep = (step) => {
  if (typeof step === 'object' && step.linkUrl) {
    return (
      <>
        {step.text}{' '}
        <a
          href={step.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ef-inline-link"
        >
          {step.linkText}
        </a>
      </>
    );
  }
  return step;
};

const RedesignProgrammingSolutions = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, viewMode } = useAuth();
  const { books, loading } = useBooks();
  const { isBookmarked, toggleBookmark } = useRedesignBookmarks();
  const isAdmin = user?.role === 'admin' && viewMode === 'admin';

  const [selectedLanguage, setSelectedLanguage] = useState('C');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRowId, setActiveRowId] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [showRunSteps, setShowRunSteps] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);

  const sharedParams = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return {
      bookId: params.get('book') || '',
      solutionId: params.get('solution') || '',
    };
  }, [location.search]);
  const isSharedView = Boolean(sharedParams.solutionId);

  const handleViewAllSolutions = useCallback(() => {
    setActiveRowId('');
    navigate(REDESIGN_ROUTES.programmingSolutions, { replace: true });
  }, [navigate]);

  useSEO({
    title: 'Programming Solutions — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the redesigned ExamFobiya Programming Solutions workspace.',
    path: REDESIGN_ROUTES.programmingSolutions,
    noindex: true,
    nofollow: true,
  });

  const flatRows = useMemo(() => {
    const rows = [];
    books.forEach((book) => {
      if (id && String(book.id) !== String(id)) return;
      normalizeSolutions(book).forEach((solution) => {
        rows.push({
          rowId: `${book.id}__${solution.id}`,
          book,
          solution,
        });
      });
    });
    return rows;
  }, [books, id]);

  useEffect(() => {
    const incomingSubject = location.state?.subjectFilter || location.state?.initialSearch;
    const incomingRowId = location.state?.activeRowId;
    if (incomingSubject || incomingRowId) {
      setSelectedLanguage('All');
      if (incomingSubject) setSubjectFilter(incomingSubject);
      if (incomingRowId) setActiveRowId(incomingRowId);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const subjectOptions = useMemo(
    () =>
      [...new Set(flatRows.map((row) => row.book.title).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b)
      ),
    [flatRows]
  );

  const filteredRows = useMemo(() => {
    if (isSharedView) {
      return flatRows.filter((row) =>
        sharedParams.bookId
          ? String(row.book.id) === String(sharedParams.bookId) &&
            String(row.solution.id) === String(sharedParams.solutionId)
          : row.rowId === sharedParams.solutionId ||
            String(row.solution.id) === String(sharedParams.solutionId)
      );
    }

    const q = searchQuery.trim().toLowerCase();
    return flatRows.filter(({ book, solution }) => {
      if (selectedLanguage !== 'All' && solution.language !== selectedLanguage) return false;
      if (subjectFilter !== 'ALL' && book.title !== subjectFilter) return false;
      if (!q) return true;
      return [
        book.title,
        book.category,
        solution.title,
        solution.language,
        solution.description,
        solution.code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [flatRows, isSharedView, sharedParams, selectedLanguage, subjectFilter, searchQuery]);

  const activeRow = useMemo(() => {
    if (filteredRows.length === 0) return null;
    return filteredRows.find((r) => r.rowId === activeRowId) || filteredRows[0];
  }, [filteredRows, activeRowId]);

  useEffect(() => {
    setShowRunSteps(false);
  }, [activeRow?.rowId]);

  const handleCopyCode = async (row) => {
    try {
      await navigator.clipboard.writeText(row.solution.code || '');
      setCopiedKey(row.rowId);
      window.setTimeout(() => setCopiedKey((c) => (c === row.rowId ? '' : c)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDeleteConfirm = () => {
    setDeleteTarget(null);
    setPreviewNoticeOpen(true);
  };

  return (
    <RedesignShell>
      <div className="ef-ws-page">
        <div className="ef-container-wide">
          {isSharedView && (
            <RedesignSharedBanner
              label="Showing shared programming solution"
              actionLabel="View All Solutions"
              onViewAll={handleViewAllSolutions}
            />
          )}

          <header className="ef-ws-header">
            <div>
              <span className="ef-ws-kicker">{isSharedView ? 'Shared Solution' : 'Code Library'}</span>
              <h1 className="ef-ws-title">
                {isSharedView && activeRow
                  ? activeRow.solution.title || 'Programming Solution'
                  : 'Programming Solutions'}
              </h1>
              {!isSharedView && (
                <p className="ef-ws-subtitle">
                  {loading
                    ? 'Loading solutions...'
                    : `${filteredRows.length} ${filteredRows.length === 1 ? 'solution' : 'solutions'} with copyable source code and run guides`}
                </p>
              )}
            </div>

            {isAdmin && !isSharedView && (
              <Link to={REDESIGN_ROUTES.addProgrammingSolution} className="ef-btn ef-btn-primary">
                Add Solution
              </Link>
            )}
          </header>

          {!isSharedView && (
          <div className="ef-ws-toolbar">
            <div className="ef-ws-chip-row" role="tablist" aria-label="Filter by programming language">
              {LANGUAGE_TABS.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="tab"
                  aria-selected={selectedLanguage === lang}
                  className={`ef-ws-chip${selectedLanguage === lang ? ' is-active' : ''}`}
                  onClick={() => setSelectedLanguage(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>

            <div className="ef-ws-search-box">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ef-code-search"
                name="codeSearch"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search programs, topics, or keywords..."
                aria-label="Search programming solutions"
              />
            </div>

            <label htmlFor="ef-code-subject">
              <span className="sr-only">Filter by book</span>
              <select
                id="ef-code-subject"
                className="ef-ws-select ef-ws-sort-select"
                value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}
              >
                <option value="ALL">All Books</option>
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj}>{subj}</option>
                ))}
              </select>
            </label>
          </div>
          )}

          {loading ? (
            <div className="ef-notice-card">Loading programming solutions...</div>
          ) : filteredRows.length === 0 ? (
            <div className="ef-notice-card">
              <p>
                {isSharedView
                  ? 'This shared programming solution could not be found.'
                  : 'No programming solutions matched your selection.'}
              </p>
              <button
                type="button"
                className="ef-btn ef-btn-outline ef-btn-sm"
                onClick={() => {
                  if (isSharedView) {
                    handleViewAllSolutions();
                  } else {
                    setSelectedLanguage('All');
                    setSubjectFilter('ALL');
                    setSearchQuery('');
                  }
                }}
              >
                {isSharedView ? 'View All Solutions' : 'Show All Solutions'}
              </button>
            </div>
          ) : (
            <div className={isSharedView ? '' : 'ef-code-split'}>
              {!isSharedView && (
              <div className="ef-code-list" role="listbox" aria-label="Solutions list">
                {filteredRows.map((row) => {
                  const isActive = activeRow?.rowId === row.rowId;
                  return (
                    <div
                      key={row.rowId}
                      className={`ef-code-list-item ef-code-list-row${isActive ? ' is-active' : ''}`}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className="ef-code-list-select"
                        onClick={() => setActiveRowId(row.rowId)}
                      >
                        <div className="ef-code-list-meta">
                          <span className="ef-pill ef-pill-accent">{row.solution.language || 'Code'}</span>
                          {row.book.category && (
                            <span className="ef-pill ef-pill-neutral">{row.book.category}</span>
                          )}
                        </div>
                        <div className="ef-code-list-title">
                          {row.solution.title || 'Untitled Program'}
                        </div>
                        <div className="ef-code-list-book">{row.book.title}</div>
                      </button>
                      <RedesignShareButton
                        url={getSolutionShareUrl(row.book.id, row.solution.id)}
                        shareKey={`sol-row:${row.rowId}`}
                        ariaLabel={`Share link to ${row.solution.title || 'programming solution'}`}
                        iconOnly
                        className="ef-list-share-btn"
                      />
                    </div>
                  );
                })}
              </div>
              )}

              {activeRow && (
                <article className="ef-code-detail-card">
                  <div className="ef-code-detail-head">
                    <div>
                      <div className="ef-code-list-meta">
                        <span className="ef-pill ef-pill-accent">{activeRow.solution.language || 'Code'}</span>
                        {activeRow.book.category && (
                          <span className="ef-pill ef-pill-neutral">{activeRow.book.category}</span>
                        )}
                        <span className="ef-table-sub">{activeRow.book.title}</span>
                      </div>
                      <h2>{activeRow.solution.title || 'Untitled Program'}</h2>
                    </div>

                    <div className="ef-table-actions">
                      <RedesignShareButton
                        url={getSolutionShareUrl(activeRow.book.id, activeRow.solution.id)}
                        shareKey={`sol-head:${activeRow.rowId}`}
                        label="Share"
                        ariaLabel={`Share link to ${activeRow.solution.title || 'programming solution'}`}
                        className="ef-btn ef-btn-outline ef-btn-sm ef-share-btn"
                      />
                      <button
                        type="button"
                        className={`ef-btn ${isBookmarked('solutions', activeRow.rowId) ? 'ef-btn-primary' : 'ef-btn-outline'} ef-btn-sm`}
                        onClick={() => toggleBookmark('solutions', activeRow.rowId)}
                        aria-pressed={isBookmarked('solutions', activeRow.rowId)}
                      >
                        {isBookmarked('solutions', activeRow.rowId) ? 'Saved' : 'Bookmark'}
                      </button>
                      {isAdmin && (
                        <>
                          <Link
                            to={REDESIGN_ROUTES.editProgrammingSolution(
                              activeRow.book.id,
                              activeRow.solution.id
                            )}
                            className="ef-btn ef-btn-outline ef-btn-sm"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="ef-btn ef-btn-danger-outline ef-btn-sm"
                            onClick={() => setDeleteTarget(activeRow)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {activeRow.solution.description && (
                    <div className="ef-code-description">
                      <DescriptionWithMath description={activeRow.solution.description} />
                    </div>
                  )}

                  <div className="ef-code-block-shell">
                    <div className="ef-code-block-bar">
                      <span>{activeRow.solution.language || 'Source Code'}</span>
                      <button
                        type="button"
                        className="ef-code-copy-btn"
                        onClick={() => handleCopyCode(activeRow)}
                      >
                        {copiedKey === activeRow.rowId ? 'Copied' : 'Copy Code'}
                      </button>
                    </div>
                    <pre className="ef-code-pre">
                      <code>{activeRow.solution.code || '// No code snippet available.'}</code>
                    </pre>
                  </div>

                  {(activeRow.solution.input || activeRow.solution.output) && (
                    <div className="ef-io-grid">
                      {activeRow.solution.input && (
                        <div className="ef-io-box">
                          <span>Sample Input</span>
                          <pre>{activeRow.solution.input}</pre>
                        </div>
                      )}
                      {activeRow.solution.output && (
                        <div className="ef-io-box">
                          <span>Sample Output</span>
                          <pre>{activeRow.solution.output}</pre>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="ef-run-panel">
                    <button
                      type="button"
                      className="ef-run-toggle"
                      onClick={() => setShowRunSteps((v) => !v)}
                      aria-expanded={showRunSteps}
                    >
                      <span>How to Run This Code</span>
                      <span>{showRunSteps ? 'Hide' : 'Show'}</span>
                    </button>
                    {showRunSteps && (() => {
                      const { option1Steps, option2Steps, option3Steps } = getRunInstructions(
                        activeRow.solution.language
                      );
                      return (
                        <div className="ef-run-body">
                          <div className="ef-run-option">
                            <h4 className="ef-run-option-title">Option 1: Using Online Compilers</h4>
                            <span className="ef-run-option-hint">Works on Android, PC and Desktop</span>
                            <ol>
                              {option1Steps.map((step, i) => (
                                <li key={i}>{renderRunStep(step)}</li>
                              ))}
                            </ol>
                          </div>

                          <div className="ef-run-option">
                            <h4 className="ef-run-option-title">Option 2: Using VS Code</h4>
                            <span className="ef-run-option-hint">Only for PC / Desktop</span>
                            <ol>
                              {option2Steps.map((step, i) => (
                                <li key={i}>{renderRunStep(step)}</li>
                              ))}
                            </ol>
                          </div>

                          <div className="ef-run-option">
                            <h4 className="ef-run-option-title">Option 3: Using Terminal</h4>
                            <span className="ef-run-option-hint">Only for PC / Desktop</span>
                            <ol>
                              {option3Steps.map((step, i) => (
                                <li key={i}>{renderRunStep(step)}</li>
                              ))}
                            </ol>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </article>
              )}
            </div>
          )}
        </div>
      </div>

      {deleteTarget && (
        <ConfirmationModal
          isOpen={Boolean(deleteTarget)}
          title="Delete Solution"
          message={`Delete "${deleteTarget.solution.title}"?`}
          confirmLabel="Delete"
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      <RedesignPreviewNoticeModal
        isOpen={previewNoticeOpen}
        onClose={() => setPreviewNoticeOpen(false)}
        targetPath="/programming-solutions"
      />
    </RedesignShell>
  );
};

export default RedesignProgrammingSolutions;
