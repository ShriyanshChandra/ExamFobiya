import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RoleViewToggle from '../components/RoleViewToggle';
import { createRoutePrefetchHandlers } from '../utils/routes';
import useSEO from '../utils/useSEO';
import { TESTING_PAGES, formatTestingPageDate } from './testingPages';
import './TestingHub.css';

const TestingHub = () => {
  const { viewMode } = useAuth();
  const isAdminView = viewMode === 'admin';

  useSEO({
    title: 'Testing Lab',
    description: 'Internal sandbox workspace for testing ExamFobiya page prototypes.',
    path: '/testing',
    noindex: true,
    nofollow: true,
  });

  return (
    <div className="testing-hub-page">
      <section className="testing-hub-shell container">
        <header className="testing-hub-header">
          <div className="testing-hub-heading">
            <span className="testing-hub-eyebrow">Testing Lab</span>
            <h1>Project Experiments &amp; Idea Sandbox</h1>
            <p>
              Test new layouts and Admin vs. User flows safely inside{' '}
              <code>src/testing</code> without modifying live production pages.
            </p>
          </div>

          <div className="testing-hub-mode-card">
            <div className="testing-hub-mode-meta">
              <span className="testing-hub-mode-label">Previewing UI As</span>
              <strong className="testing-hub-mode-value">
                {isAdminView ? 'Admin' : 'Standard User'}
              </strong>
              <span className="testing-hub-mode-note">
                Stored account role remains Admin
              </span>
            </div>
            <RoleViewToggle variant="panel" />
          </div>
        </header>

        <div className="testing-ideas-grid">
          {TESTING_PAGES.map((idea) => (
            <article key={idea.id} className="testing-idea-card">
              <div className="testing-idea-top">
                <span className="testing-idea-tag">{idea.tag}</span>
                <code className="testing-idea-route">{idea.route}</code>
              </div>
              <h2>{idea.name}</h2>
              <p>{idea.description}</p>
              <div className="testing-idea-dates">
                <span>Created: {formatTestingPageDate(idea.createdAt)}</span>
                <span>Modified: {formatTestingPageDate(idea.lastModified)}</span>
              </div>
              <div className="testing-idea-actions">
                <Link
                  to={idea.route}
                  className="testing-idea-btn"
                  {...createRoutePrefetchHandlers(idea.route)}
                >
                  <span>Open Page</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default TestingHub;
