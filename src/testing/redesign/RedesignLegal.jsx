import React from 'react';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    points: [
      'By accessing or using ExamFobiya, you agree to these Terms and Conditions.',
      'If you do not agree, please do not use the website or create an account.',
    ],
  },
  {
    id: 'service',
    title: '2. Description of the Service',
    points: [
      'ExamFobiya provides information and resources related to books, study materials, indexes, programming solutions, question links, and academic reference content.',
      'Some features may use AI-assisted parsing or suggestions; users and administrators remain responsible for verifying accuracy.',
      'We may update, remove, suspend, or change parts of the website, content, links, or features at any time.',
    ],
  },
  {
    id: 'security',
    title: '3. Accounts and Security',
    points: [
      'You are responsible for maintaining the confidentiality of your login credentials and activity under your account.',
      'Provide accurate information when registering and keep account details up to date.',
      'We may suspend or restrict access if an account is misused or violates these terms.',
    ],
  },
  {
    id: 'acceptable-use',
    title: '4. Acceptable Use',
    points: [
      'You agree not to misuse the website, scrape protected data, bypass access controls, overload endpoints, or submit unlawful content.',
      'Automated access, bulk copying, reverse engineering, and vulnerability probing are not permitted without written permission.',
    ],
  },
  {
    id: 'ip',
    title: '5. Content and Intellectual Property',
    points: [
      'Website design, branding, and original content are owned by or licensed to ExamFobiya unless stated otherwise.',
      'Books, author names, cover images, questions, and related materials may belong to their respective owners.',
      'Rights holders may contact examfobiya@gmail.com with details to request review or removal.',
    ],
  },
  {
    id: 'educational',
    title: '6. Educational and Informational Use',
    points: [
      'ExamFobiya helps students discover and navigate study materials and does not guarantee exam outcomes or uninterrupted availability.',
      'ExamFobiya is not affiliated with any university, publisher, or examination authority unless expressly stated.',
    ],
  },
  {
    id: 'liability',
    title: '7. Disclaimers & Changes',
    points: [
      'The website is provided on an as-is and as-available basis to the extent permitted by applicable law.',
      'We may revise these Terms from time to time; continued use indicates acceptance of the revised version.',
    ],
  },
];

const PRIVACY_SECTIONS = [
  {
    id: 'collect',
    title: '1. Information We Collect',
    points: [
      'Account details such as email address, username, and authentication metadata.',
      'Verification and recovery information, including short-lived OTP codes.',
      'User preferences such as theme selection, saved items, and account settings.',
      'Usage metrics, performance data, and runtime error logs to diagnose crashes and maintain stability.',
      'Local browser storage for theme preferences, dismissed prompts, and preview state.',
    ],
  },
  {
    id: 'use',
    title: '2. Why We Use This Information',
    points: [
      'To create and secure accounts and authenticate protected areas.',
      'To send OTP emails for verification and password recovery.',
      'To provide saved items, admin dashboards, content management, and maintenance controls.',
      'To operate, improve, monitor, and protect the website.',
    ],
  },
  {
    id: 'providers',
    title: '3. Services and Providers',
    points: [
      'Firebase Authentication, Firestore, and related Google Firebase infrastructure.',
      'Vercel hosting and performance analytics tooling.',
      'Brevo email infrastructure for OTP and account notifications.',
      'Google Gemini AI services for admin-assisted content parsing.',
    ],
  },
  {
    id: 'sharing',
    title: '4. Sharing & Retention',
    points: [
      'We share data with infrastructure providers only as needed to operate and secure the site.',
      'We do not sell personal information.',
      'Account records remain while active or as needed for legitimate operational or legal purposes.',
    ],
  },
  {
    id: 'rights',
    title: '5. Your Rights & Contact',
    points: [
      'Contact examfobiya@gmail.com to request access, correction, or deletion of personal data where applicable.',
      'For Indian residents, this notice aligns with the principles of the Digital Personal Data Protection Act, 2023.',
    ],
  },
];

const RedesignLegal = ({ mode = 'terms' }) => {
  const isPrivacy = mode === 'privacy';
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  useSEO({
    title: `${isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'} — ExamFobiya 3.0 Preview`,
    description: 'Testing Lab preview of redesigned legal documentation pages.',
    path: isPrivacy ? REDESIGN_ROUTES.privacy : REDESIGN_ROUTES.terms,
    noindex: true,
    nofollow: true,
  });

  return (
    <RedesignShell>
      <section className="ef-page-band">
        <div className="ef-container">
          <span className="ef-pill ef-pill-neutral">Legal</span>
          <h1 className="ef-ws-title" style={{ marginTop: '0.75rem' }}>
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
          <p className="ef-page-lead">
            {isPrivacy
              ? 'How ExamFobiya collects, stores, uses, and protects account and study platform data.'
              : 'Guidelines governing the use of ExamFobiya study resources, accounts, and tools.'}
          </p>
        </div>
      </section>

      <div className="ef-container ef-legal-layout">
        <aside className="ef-legal-toc" aria-label="On this page">
          <h2>On this page</h2>
          <nav>
            {sections.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`}>{sec.title}</a>
            ))}
          </nav>
        </aside>

        <article className="ef-legal-article">
          {sections.map((sec) => (
            <section key={sec.id} id={sec.id} className="ef-legal-section">
              <h2>{sec.title}</h2>
              <ul>
                {sec.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      </div>
    </RedesignShell>
  );
};

export default RedesignLegal;
