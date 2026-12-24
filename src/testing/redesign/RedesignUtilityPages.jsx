import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

export const RedesignWelcome = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  useSEO({
    title: 'Welcome — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the ExamFobiya 3.0 welcome screen.',
    path: REDESIGN_ROUTES.welcome,
    noindex: true,
    nofollow: true,
  });

  return (
    <RedesignShell>
      <div className="ef-container">
        <div className="ef-center-card">
          <span className="ef-pill ef-pill-accent">{isAdmin ? 'Admin Account' : 'Student Account'}</span>
          <h1>Welcome to ExamFobiya{user?.username ? `, ${user.username}` : ''}.</h1>
          <p>
            Your workspace is ready. Jump into textbooks, previous year question papers, code solutions, or your dashboard.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Link to={isAdmin ? REDESIGN_ROUTES.admin : REDESIGN_ROUTES.home} className="ef-btn ef-btn-primary">
              {isAdmin ? 'Open Dashboard' : 'Go to Home'}
            </Link>
            <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline">
              Browse Books
            </Link>
          </div>
        </div>
      </div>
    </RedesignShell>
  );
};

export const RedesignMaintenance = () => {
  useSEO({
    title: 'Maintenance — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the ExamFobiya 3.0 maintenance state.',
    path: REDESIGN_ROUTES.maintenance,
    noindex: true,
    nofollow: true,
  });

  return (
    <RedesignShell>
      <div className="ef-container">
        <div className="ef-center-card">
          <span className="ef-pill ef-pill-highlight">Scheduled Maintenance</span>
          <h1>We will be back shortly.</h1>
          <p>
            ExamFobiya is performing routine updates to improve performance and reliability. Check back in a few minutes.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Link to={REDESIGN_ROUTES.home} className="ef-btn ef-btn-outline">
              Return to 3.0 Home
            </Link>
          </div>
        </div>
      </div>
    </RedesignShell>
  );
};
