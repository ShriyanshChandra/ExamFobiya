import React from 'react';
import { Link } from 'react-router-dom';
import WellnessPage from '../../pages/wellness/WellnessPage';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const RedesignWellness = () => {
  useSEO({
    title: 'Wellness & Health — ExamFobiya 3.0 Preview',
    description: 'Testing Lab wrapper preview for Student Wellness & Health inside ExamFobiya 3.0.',
    path: REDESIGN_ROUTES.wellness,
    noindex: true,
    nofollow: true,
  });

  return (
    <RedesignShell>
      <div className="ef-embed-bar">
        <div className="ef-container-wide ef-embed-bar-inner">
          <strong>Student Wellness &amp; Health Guide (Reusing Existing Content)</strong>
          <Link to={REDESIGN_ROUTES.home} className="ef-btn ef-btn-outline ef-btn-sm">
            Back to 3.0 Home
          </Link>
        </div>
      </div>
      <div className="ef-embed-frame">
        <WellnessPage />
      </div>
    </RedesignShell>
  );
};

export default RedesignWellness;
