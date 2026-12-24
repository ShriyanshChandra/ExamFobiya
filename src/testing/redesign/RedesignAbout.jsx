import React from 'react';
import { Link } from 'react-router-dom';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const COURSES = [
  {
    code: 'PGDCA',
    title: 'Post Graduate Diploma in Computer Applications',
    description: 'Focused resources that help learners move quickly from revision to exam readiness.',
    features: ['Comprehensive textbooks', 'Solved questions', 'Syllabus breakdown'],
  },
  {
    code: 'DCA',
    title: 'Diploma in Computer Applications',
    description: 'Foundational materials designed for clarity, practice, and confident progress.',
    features: ['Fundamental concepts', 'Practical guides', 'Exam preparation kits'],
  },
  {
    code: 'BCA',
    title: 'Bachelor of Computer Applications',
    description: 'Structured academic support for core subjects, projects, and deeper technical study.',
    features: ['Core programming books', 'Advanced topics', 'Project guidelines'],
  },
];

const HIGHLIGHTS = [
  {
    title: 'Curated for your syllabus',
    description: 'We focus on practical academic material that matches what students actually need for coursework.',
  },
  {
    title: 'Easy to preview',
    description: 'Detailed indexes help you understand the content before you decide which book fits your semester.',
  },
  {
    title: 'Built for exam season',
    description: 'From textbooks to previous year questions and code solutions, everything is organized around real prep.',
  },
];

const TEAM = [
  {
    id: 'owner',
    initials: 'EF',
    name: 'Owner Profile',
    role: 'Platform Leadership & Academic Content Creation',
    bio: 'Owner details and leadership profile will be announced soon.',
    tags: ['Leadership', 'Content Creation', 'ExamFobiya'],
    email: 'mailto:examfobiya@gmail.com',
  },
  {
    id: 'dev-team',
    initials: 'SD',
    name: 'Software Development Team',
    role: 'Engineering & Quality Assurance',
    members: [
      {
        id: 'shriyansh',
        initials: 'S',
        name: 'Shriyansh',
        role: 'Lead Developer & Software Engineer',
        links: [
          { label: 'Email', href: 'mailto:chandrashriyansh@gmail.com', external: false },
          { label: 'Portfolio', href: 'https://portfolio-iota-murex-53.vercel.app/', external: true },
        ],
      },
      {
        id: 'bhavesh',
        initials: 'B',
        name: 'Bhavesh',
        role: 'Software Engineer & Tester',
        links: [
          { label: 'Instagram', href: 'https://www.instagram.com/_bhaxvsh/', external: true },
        ],
      },
    ],
    tags: ['Full-Stack Dev', 'React & Node.js', 'QA Testing'],
  },
  {
    id: 'editor',
    initials: 'ED',
    name: 'Editorial Team',
    role: 'Media, Image Editing & Visual Creation',
    members: [
      {
        id: 'ansh',
        initials: 'A',
        name: 'Ansh',
        role: 'Media & Image Editor',
        links: [
          { label: 'Instagram', href: 'https://www.instagram.com/_yours_truly_8055_/', external: true },
        ],
      },
    ],
    tags: ['Media Editing', 'Image Editing', 'Visual Generation'],
  },
];

const RedesignAbout = () => {
  useSEO({
    title: 'About Us — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the redesigned ExamFobiya About Us page.',
    path: REDESIGN_ROUTES.about,
    noindex: true,
    nofollow: true,
  });

  return (
    <RedesignShell>
      <section className="ef-page-band ef-page-band-dots">
        <div className="ef-container ef-page-band-inner">
          <span className="ef-pill ef-pill-accent">About ExamFobiya</span>
          <h1 className="ef-hero-title" style={{ maxWidth: '22ch', marginTop: '0.9rem' }}>
            Your BCA, DCA &amp; PGDCA study companion.
          </h1>
          <p className="ef-page-lead">
            We help students discover useful textbooks, clear syllabus indexes, solved previous year questions, and programming solutions without the usual clutter.
          </p>

          <div className="ef-about-stats">
            <div className="ef-about-stat">
              <strong>3 Programs</strong>
              <span>BCA, DCA &amp; PGDCA covered</span>
            </div>
            <div className="ef-about-stat">
              <strong>Focused</strong>
              <span>Organized around university syllabi</span>
            </div>
            <div className="ef-about-stat">
              <strong>Fast</strong>
              <span>Built to browse and compare cleanly</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ef-section">
        <div className="ef-container ef-about-split">
          <div>
            <span className="ef-section-kicker">Our mission</span>
            <h2 className="ef-section-title" style={{ marginBottom: '0.9rem' }}>
              Make exam preparation feel organized, not overwhelming.
            </h2>
            <p className="ef-page-lead" style={{ marginTop: 0 }}>
              Instead of forcing students to dig through scattered folders and dead links, ExamFobiya brings textbooks, structured indexes, question papers, and working code solutions into one calm academic workspace.
            </p>
            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
              <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-primary">
                Explore Books
              </Link>
              <Link to={REDESIGN_ROUTES.wellness} className="ef-btn ef-btn-outline">
                Student Wellness Guide
              </Link>
            </div>
          </div>

          <div className="ef-about-panel">
            <h3>What we care about</h3>
            <ul className="ef-clean-list">
              <li>Useful academic resources over visual clutter</li>
              <li>Course-specific guidance mapped to actual exam patterns</li>
              <li>Clean readability for long late-night study sessions</li>
              <li>Respecting student attention and privacy</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="ef-section">
        <div className="ef-container">
          <div className="ef-section-head">
            <div>
              <span className="ef-section-kicker">Programs covered</span>
              <h2 className="ef-section-title">Built around the courses students search for</h2>
            </div>
          </div>
          <div className="ef-3col-grid">
            {COURSES.map((course) => (
              <article key={course.code} className="ef-editorial-card">
                <span className="ef-pill ef-pill-accent" style={{ alignSelf: 'flex-start' }}>{course.code}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <ul className="ef-clean-list" style={{ marginTop: '0.35rem', fontSize: '0.88rem' }}>
                  {course.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ef-section">
        <div className="ef-container">
          <div className="ef-section-head">
            <div>
              <span className="ef-section-kicker">Why students choose us</span>
              <h2 className="ef-section-title">Arranged to reduce friction and save time</h2>
            </div>
          </div>
          <div className="ef-3col-grid">
            {HIGHLIGHTS.map((item) => (
              <article key={item.title} className="ef-editorial-card">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ef-section ef-section-last">
        <div className="ef-container">
          <div className="ef-section-head">
            <div>
              <span className="ef-section-kicker">Team</span>
              <h2 className="ef-section-title">People behind ExamFobiya</h2>
            </div>
          </div>
          <div className="ef-3col-grid">
            {TEAM.map((member) => (
              <article key={member.id} className="ef-editorial-card">
                <div className="ef-team-avatar">{member.initials}</div>
                <h3>{member.name}</h3>
                <span className="ef-team-role">{member.role}</span>
                {member.members && (
                  <div className="ef-team-tags">
                    {member.tags.map((tag) => (
                      <span key={tag} className="ef-pill ef-pill-neutral">{tag}</span>
                    ))}
                  </div>
                )}
                {member.bio && <p>{member.bio}</p>}
                {member.members ? (
                  <ul className="ef-team-sublist">
                    {member.members.map((dev) => (
                      <li key={dev.id} className="ef-team-subitem">
                        <span className="ef-team-subavatar">{dev.initials}</span>
                        <div className="ef-team-subinfo">
                          <strong>{dev.name}</strong>
                          <span>{dev.role}</span>
                          <div className="ef-team-sublinks">
                            {dev.links.map((link) => (
                              <a
                                key={link.label}
                                href={link.href}
                                target={link.external ? '_blank' : undefined}
                                rel={link.external ? 'noopener noreferrer' : undefined}
                                className="ef-btn ef-btn-outline ef-btn-sm"
                              >
                                {link.label}
                              </a>
                            ))}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {!member.members && (
                  <div className="ef-team-tags">
                    {member.tags.map((tag) => (
                      <span key={tag} className="ef-pill ef-pill-neutral">{tag}</span>
                    ))}
                  </div>
                )}
                {member.email && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <a href={member.email} className="ef-btn ef-btn-outline ef-btn-sm">Email</a>
                    {member.website && (
                      <a href={member.website} target="_blank" rel="noopener noreferrer" className="ef-btn ef-btn-ghost ef-btn-sm">
                        Portfolio
                      </a>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </RedesignShell>
  );
};

export default RedesignAbout;
