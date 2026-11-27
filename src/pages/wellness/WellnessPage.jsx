import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import useSEO from '../../utils/useSEO';
import {
  WindIcon,
  ClockIcon,
  ActivityIcon,
  EyeIcon,
  DropletIcon,
  MoonIcon,
  CheckIcon,
  SparklesIcon,
  BookOpenIcon,
  HeartIcon,
  ArrowRightIcon,
  CompassIcon,
  ShieldAlertIcon
} from './WellnessIcons';

// Background images specifically composed with subject on one side & negative space on the other
import wellnessDiagBg from '../../assets/wellness/wellness-diag-bg.jpg';
import boxBreathingBg from '../../assets/wellness/box-breathing-bg.jpg';
import groundingBg from '../../assets/wellness/grounding-bg.jpg';
import studyFocusBg from '../../assets/wellness/study-focus-bg.jpg';
import sleepRoutineBg from '../../assets/wellness/sleep-routine-bg.jpg';
import ergonomicsBg from '../../assets/wellness/ergonomics-bg.jpg';
import perspectiveCalmBg from '../../assets/wellness/perspective-calm-bg.jpg';

import './Wellness.css';

export default function WellnessPage() {
  useSEO({
    title: 'Student Wellness & Exam Stress Guide - ExamFobiya',
    description: 'Evidence-based exam stress and wellness guide for BCA, DCA, and PGDCA students. Learn 4-4-4-4 box breathing, 5-4-3-2-1 sensory grounding, 25/5 study sprints, sleep consolidation, and programmer desk ergonomics.',
    path: '/wellness',
    keywords: 'exam stress guide, student mental health, BCA study wellness, exam anxiety relief, 4-4-4-4 box breathing, 25/5 study method, programmer ergonomics'
  });

  const [activeTab, setActiveTab] = useState('posture');

  const cognitiveStates = [
    {
      num: '01',
      title: 'Acute Panic & Freeze',
      signal: 'Racing heart, shallow breath, feeling blank.',
      action: 'Apply 4-4-4-4 Box Breathing immediately.'
    },
    {
      num: '02',
      title: 'Mental Fog & Fatigue',
      signal: 'Rereading the same lines of code 4 times.',
      action: 'Drink 250ml water and walk 2 minutes.'
    },
    {
      num: '03',
      title: 'Distracted & Scattered',
      signal: 'Compulsive tab-switching and notification checking.',
      action: 'Apply 5-4-3-2-1 Sensory Grounding.'
    },
    {
      num: '04',
      title: 'Time Pressure Paralysis',
      signal: 'Obsessing over passing marks and days remaining.',
      action: 'Commit strictly to one 25-minute study sprint.'
    }
  ];

  const breathingPhases = [
    { step: '1', name: 'Inhale (4s)', desc: 'Breathe in slowly through the nose, expanding your lower diaphragm completely.' },
    { step: '2', name: 'Hold (4s)', desc: 'Retain the breath with relaxed shoulders and jaw; avoid clamping the throat.' },
    { step: '3', name: 'Exhale (4s)', desc: 'Release smoothly through the mouth, emptying lungs to engage the vagus nerve.' },
    { step: '4', name: 'Hold (4s)', desc: 'Pause empty for 4 seconds before the next cycle to clear cortisol spikes.' }
  ];

  const sensorySteps = [
    { count: '5', label: 'SEE', text: '5 concrete objects: monitor edge, textbook spine, pen grip, ceiling corner, clock.' },
    { count: '4', label: 'FEEL', text: '4 physical textures: cool desk surface, chair back support, shoes on floor, shirt fabric.' },
    { count: '3', label: 'HEAR', text: '3 ambient sounds: fan hum, distant traffic or keyboard clicks, your own calm breath.' },
    { count: '2', label: 'SMELL', text: '2 subtle scents: fresh printer paper or pencil graphite, faint coffee or tea aroma.' },
    { count: '1', label: 'TASTE', text: '1 intentional sip of cold water, noticing temperature and swallowing sensation.' }
  ];

  const sprintPhases = [
    {
      time: '25 MIN',
      phase: 'Deep Focus Sprint',
      desc: 'Monotask on one single syllabus unit, past-year question paper, or algorithm. Mute phone notifications.'
    },
    {
      time: '5 MIN',
      phase: 'Zero-Screen Recovery',
      desc: 'Stand up immediately. Drink 200ml water, do 3 shoulder rolls, look into the distance. Avoid social media.'
    },
    {
      time: '4 CYCLES',
      phase: '30-Min Restorative Milestone',
      desc: 'After four sprints (100 mins study time), take an extended restorative break: light meal, walk, or full rest.'
    }
  ];

  const sleepPillars = [
    {
      title: 'Synaptic Storage',
      text: 'During slow-wave NREM sleep, the hippocampus transfers daytime formulas, algorithms, and theory into stable neocortical long-term memory.'
    },
    {
      title: '60-Min Screen Curfew',
      text: 'IDE blue light aggressively suppresses melatonin secretion. Power down screens 1 hour before sleep; use physical paper notes for final review.'
    },
    {
      title: '3:00 PM Caffeine Cutoff',
      text: 'Caffeine has a 5 to 7 hour half-life. Afternoon energy drinks delay deep restorative sleep stages, causing morning brain fog.'
    }
  ];

  const eveChecklist = [
    'Admit card / hall ticket printed and checked',
    '3 tested ballpoint pens, pencil, ruler packed',
    'College ID & water bottle placed beside bag by 8:30 PM',
    '2 alarms set 20 mins apart; lights out by 10:30 PM'
  ];

  const posturePoints = [
    {
      title: '90° Biomechanical Alignment',
      desc: 'Monitor top third at eye level. Elbows and knees bent at 90°. Lumbar backrest firmly supported; feet flat on floor.'
    },
    {
      title: 'The 20-20-20 Eye Rule',
      desc: 'Every 20 minutes, gaze at an object 20 feet away for 20 seconds. Relaxes the ciliary muscles and eliminates ocular strain.'
    },
    {
      title: 'Cervical Spine Protection',
      desc: 'Elevate laptop on books or stand to eye level. Looking down at a screen exerts up to 27kg of strain on the neck.'
    },
    {
      title: 'Hydration Brain Anchor',
      desc: 'Brain tissue is ~75% water. A mild 2% dehydration drop reduces concentration by 15%. Keep water within arm\'s reach.'
    }
  ];

  const chairStretches = [
    { name: 'Neck & Chin Tucks', duration: '60s', desc: 'Tuck chin straight back into neck, hold 5s, then tilt ear gently to shoulder.' },
    { name: 'Wrist Flexor Stretch', duration: '45s', desc: 'Extend arm with palm facing up, pull fingers gently back with opposite hand.' },
    { name: 'Seated Spinal Twist', duration: '45s', desc: 'Sit upright, place hand on opposite knee, rotate torso gently and look back.' },
    { name: 'Shoulder Blade Retraction', duration: '30s', desc: 'Pinch shoulder blades firmly together for 5s, release, and repeat 6 times.' }
  ];

  const energizerCircuit = [
    { step: '01', title: 'Spot March & Arm Circles', time: '2 mins', desc: 'March in place with high knees and rotate arms to boost blood circulation.' },
    { step: '02', title: 'Bodyweight Chair Squats', time: '2 mins', desc: 'Stand up and sit down lightly on chair edge, keeping chest open and spine straight.' },
    { step: '03', title: 'Wall Push-Ups', time: '2 mins', desc: 'Place palms on wall shoulder-width apart, lower chest slowly and push back firmly.' },
    { step: '04', title: 'Standing Quad & Calf Stretch', time: '2 mins', desc: 'Hold chair for balance, bend knee to pull heel to glute for 30s per leg.' },
    { step: '05', title: 'Deep Breaths & 250ml Water', time: '2 mins', desc: 'Take 4 deep belly breaths, drink a glass of room-temperature water, and resume.' }
  ];

  const warningSigns = [
    'Inability to sleep or eat continuously for multiple consecutive days',
    'Severe physical tremors, hyperventilation, or persistent panic episodes',
    'Overwhelming thoughts that one exam defines your entire future worth',
    'Complete withdrawal from family, friends, and basic daily care'
  ];

  return (
    <div className="wellness-container wellness-page">
      {/* ── Hero Banner Section (Modeled after About_us hero) ── */}
      <div className="wellness-hero-section">
        <div className="wellness-hero-inner">
          <p className="wellness-eyebrow">Student Health &amp; Wellness</p>
          <h1 className="wellness-hero-title">Wellness &amp; Exam Stress Guide</h1>
          <p className="wellness-hero-subtitle">
            Calm, evidence-based practices designed to reset test anxiety, sharpen study focus, and protect physical stamina throughout your exam semester.
          </p>

          <div className="wellness-hero-stats">
            <div className="wellness-stat-card">
              <span className="wellness-stat-value">4-4-4-4</span>
              <span className="wellness-stat-label">Box Breathing Reset</span>
            </div>
            <div className="wellness-stat-card">
              <span className="wellness-stat-value">25 / 5 min</span>
              <span className="wellness-stat-label">Study Sprint Intervals</span>
            </div>
            <div className="wellness-stat-card">
              <span className="wellness-stat-value">20-20-20</span>
              <span className="wellness-stat-label">Posture &amp; Eye Care</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content Wrapper with Full-Bleed Image Background Cards (Alternating Left/Right) ── */}
      <div className="wellness-content-wrapper">
        {/* ── Module 01: Pre-Study Cognitive Baseline (Main Image on RIGHT, Text on LEFT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-left">
          <img
            src={wellnessDiagBg}
            alt="Aesthetic student desk setup in warm sunlight"
            className="wellness-heroic-bg"
            loading="eager"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">COGNITIVE BASELINE</span>
            <h2 className="wellness-feature-title">Recognize Your Mental State Before Opening Books</h2>
            <p className="wellness-feature-text">
              High stress and anxiety constrict working memory and logical synthesis. Check your current physiological signal to apply the matching countermeasure:
            </p>

            <div className="wellness-mini-matrix-grid">
              {cognitiveStates.map((state) => (
                <div key={state.num} className="wellness-mini-matrix-card">
                  <div className="wellness-mini-matrix-top">
                    <span className="wellness-mini-matrix-num">STATE {state.num}</span>
                    <strong className="wellness-mini-matrix-title">{state.title}</strong>
                  </div>
                  <p className="wellness-mini-matrix-signal"><strong>Signal:</strong> {state.signal}</p>
                  <p className="wellness-mini-matrix-action"><strong>Action:</strong> {state.action}</p>
                </div>
              ))}
            </div>

            <div className="wellness-tip-strip">
              <span className="wellness-tip-accent" />
              <p className="wellness-tip-text">
                <strong>Optimal Performance Rule:</strong> A moderate level of alertness sharpens recall, but panic shuts down executive function. Ground your physiology first.
              </p>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <SparklesIcon size={16} />
            <span>Pre-Study Mindset &amp; Cognitive Baseline</span>
          </div>
        </section>

        {/* ── Module 02: 4-4-4-4 Box Breathing (Main Image on LEFT, Text on RIGHT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-right">
          <img
            src={boxBreathingBg}
            alt="Student sitting calmly in deep box breathing meditation with glowing airflow waves"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">VAGUS NERVE REGULATION</span>
            <h2 className="wellness-feature-title">The 4-4-4-4 Box Breathing Protocol</h2>
            <p className="wellness-feature-text">
              When test anxiety strikes, shallow chest breathing reduces arterial CO2 and elevates heart rate. Box breathing directly stimulates the parasympathetic vagus nerve, calming your cardiovascular system within 60 seconds.
            </p>

            <div className="wellness-step-list">
              {breathingPhases.map((phase) => (
                <div key={phase.step} className="wellness-step-item">
                  <div className="wellness-step-num">{phase.step}</div>
                  <div className="wellness-step-content">
                    <strong className="wellness-step-title">{phase.name}</strong>
                    <p className="wellness-step-desc">{phase.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="wellness-tip-strip">
              <span className="wellness-tip-accent" />
              <p className="wellness-tip-text">
                <strong>Execution Rule:</strong> Repeat 4 full cycles (~60 seconds) in your chair before reading the question paper or after encountering a difficult coding question.
              </p>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <WindIcon size={16} />
            <span>Vagus Nerve Parasympathetic Reset</span>
          </div>
        </section>

        {/* ── Module 03: 5-4-3-2-1 Sensory Grounding (Main Image on RIGHT, Text on LEFT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-left">
          <img
            src={groundingBg}
            alt="Tactile grounding arrangement with stacked zen stones, teacup, and green leaf"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">PANIC DE-ESCALATION</span>
            <h2 className="wellness-feature-title">5-4-3-2-1 Sensory Grounding Method</h2>
            <p className="wellness-feature-text">
              During exam dread, the amygdala triggers rapid catastrophe loops (&ldquo;What if I fail this semester?&rdquo;). Grounding forcefully reclaims working memory by anchoring your attention to immediate physical sensations.
            </p>

            <div className="wellness-step-list">
              {sensorySteps.map((step) => (
                <div key={step.count} className="wellness-step-item">
                  <div className="wellness-step-num wellness-step-num--badge">
                    <span>{step.count}</span>
                    <small>{step.label}</small>
                  </div>
                  <div className="wellness-step-content">
                    <p className="wellness-step-desc wellness-step-desc--sensory">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="wellness-tip-strip">
              <span className="wellness-tip-accent" />
              <p className="wellness-tip-text">
                <strong>Why it works:</strong> The brain cannot run a high-intensity panic narrative while simultaneously cataloging multi-sensory environmental inputs.
              </p>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <CompassIcon size={16} />
            <span>Sensory Working Memory Reclaim</span>
          </div>
        </section>

        {/* ── Module 04: 25/5 Study Sprint Architecture (Main Image on LEFT, Text on RIGHT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-right">
          <img
            src={studyFocusBg}
            alt="Minimalist productivity workspace with glowing hourglass timer and open notebook"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">ATTENTION RETENTION</span>
            <h2 className="wellness-feature-title">The 25/5 Study Sprint Architecture</h2>
            <p className="wellness-feature-text">
              Unbroken 4-hour cramming sessions trigger severe synaptic fatigue and an illusion of competence. Controlled intervals sustain high-density working memory and preserve study stamina.
            </p>

            <div className="wellness-sprint-cards">
              {sprintPhases.map((sprint, idx) => (
                <div key={idx} className="wellness-sprint-item">
                  <div className="wellness-sprint-tag">{sprint.time}</div>
                  <div className="wellness-sprint-details">
                    <strong className="wellness-sprint-name">{sprint.phase}</strong>
                    <p className="wellness-sprint-desc">{sprint.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="wellness-tip-strip">
              <span className="wellness-tip-accent" />
              <p className="wellness-tip-text">
                <strong>Attention Reality:</strong> Quality of revision beats raw desk hours. 100 minutes of structured sprints yield greater retention than 5 hours of distracted fatigue.
              </p>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <ClockIcon size={16} />
            <span>Ultradian Attention Cycle Optimization</span>
          </div>
        </section>

        {/* ── Module 05: Sleep Architecture & Exam Eve (Main Image on RIGHT, Text on LEFT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-left">
          <img
            src={sleepRoutineBg}
            alt="Nocturnal bedroom scene with glowing bedside lamp and moonlit window"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">BRAIN RECHARGE</span>
            <h2 className="wellness-feature-title">Protect Your Biological Hard Drive</h2>
            <p className="wellness-feature-text">
              Pulling an all-nighter before an exam degrades cognitive processing speed by 38%. Sleep is not time lost—it is the biological process of permanent memory encoding and write-back.
            </p>

            <div className="wellness-pillars-grid">
              {sleepPillars.map((pillar, idx) => (
                <div key={idx} className="wellness-pillar-box">
                  <h4 className="wellness-pillar-heading">{pillar.title}</h4>
                  <p className="wellness-pillar-body">{pillar.text}</p>
                </div>
              ))}
            </div>

            <div className="wellness-checklist-card">
              <div className="wellness-checklist-top">
                <CheckIcon size={16} />
                <span className="wellness-checklist-title">Exam Eve Checklist (Completed by 8:30 PM)</span>
              </div>
              <div className="wellness-checklist-grid">
                {eveChecklist.map((item, idx) => (
                  <div key={idx} className="wellness-check-point">
                    <span className="wellness-check-dot" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <MoonIcon size={16} />
            <span>Synaptic Long-Term Memory Transfer</span>
          </div>
        </section>

        {/* ── Module 06: Programmer Ergonomics & Mobility (Main Image on LEFT, Text on RIGHT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-right">
          <img
            src={ergonomicsBg}
            alt="Modern programmer ergonomic workstation with mesh chair and elevated monitor"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">PHYSICAL ALIGNMENT</span>
            <h2 className="wellness-feature-title">Combat Slouching &amp; Screen Fatigue</h2>
            <p className="wellness-feature-text">
              Hunched posture restricts thoracic expansion and reduces cerebral oxygenation by up to 20%. Counteract long coding and study marathons with physical alignment.
            </p>

            {/* Interactive Tabs */}
            <div className="wellness-tab-bar" role="tablist" aria-label="Physical resilience modes">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'posture'}
                className={`wellness-tab-btn ${activeTab === 'posture' ? 'wellness-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('posture')}
              >
                <ActivityIcon size={15} />
                <span>Posture &amp; Eye Care</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'stretches'}
                className={`wellness-tab-btn ${activeTab === 'stretches' ? 'wellness-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('stretches')}
              >
                <EyeIcon size={15} />
                <span>3-Min Chair Stretches</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'energizer'}
                className={`wellness-tab-btn ${activeTab === 'energizer' ? 'wellness-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('energizer')}
              >
                <DropletIcon size={15} />
                <span>10-Min Energizer Circuit</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="wellness-tab-content">
              {activeTab === 'posture' && (
                <div className="wellness-points-grid">
                  {posturePoints.map((pt, idx) => (
                    <div key={idx} className="wellness-point-card">
                      <h4 className="wellness-point-title">{pt.title}</h4>
                      <p className="wellness-point-desc">{pt.desc}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'stretches' && (
                <div className="wellness-stretches-list">
                  {chairStretches.map((s, idx) => (
                    <div key={idx} className="wellness-stretch-row">
                      <span className="wellness-stretch-duration">{s.duration}</span>
                      <div className="wellness-stretch-info">
                        <strong className="wellness-stretch-name">{s.name}</strong>
                        <p className="wellness-stretch-guide">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'energizer' && (
                <div className="wellness-energizer-list">
                  {energizerCircuit.map((item, idx) => (
                    <div key={idx} className="wellness-circuit-item">
                      <span className="wellness-circuit-step">{item.step}</span>
                      <div className="wellness-circuit-body">
                        <div className="wellness-circuit-header">
                          <strong className="wellness-circuit-name">{item.title}</strong>
                          <span className="wellness-circuit-time">{item.time}</span>
                        </div>
                        <p className="wellness-circuit-desc">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <ActivityIcon size={16} />
            <span>Spinal Alignment &amp; Ciliary Eye Relief</span>
          </div>
        </section>

        {/* ── Module 07: Long-Term Perspective & Self-Care (Main Image on RIGHT, Text on LEFT) ── */}
        <section className="wellness-heroic-card wellness-heroic-card--text-left">
          <img
            src={perspectiveCalmBg}
            alt="Inspiring tranquil mountain sunrise through study window"
            className="wellness-heroic-bg"
            loading="lazy"
          />
          <div className="wellness-heroic-overlay" />
          <div className="wellness-heroic-content">
            <span className="wellness-feature-badge">HEALTHY MINDSET</span>
            <h2 className="wellness-feature-title">Exams Test Preparation, Not Your Human Worth</h2>
            <p className="wellness-feature-text">
              Semester exams evaluate specific syllabus coverage in a single 3-hour window—they do not define your intelligence, problem-solving capability, or future career potential.
            </p>

            <div className="wellness-warning-card">
              <div className="wellness-warning-header">
                <HeartIcon size={18} />
                <span className="wellness-warning-label">Warning Signs to Pause &amp; Seek Rest</span>
              </div>
              <ul className="wellness-warning-items">
                {warningSigns.map((sign, idx) => (
                  <li key={idx} className="wellness-warning-item">
                    <span className="wellness-warning-bullet" />
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="wellness-disclaimer-box" role="note">
              <ShieldAlertIcon size={18} className="wellness-disclaimer-icon" />
              <p className="wellness-disclaimer-text">
                <strong>Educational Disclaimer:</strong> This guide provides general lifestyle and self-care tips for academic preparation. It is not clinical or medical advice. If experiencing acute distress, reach out to trusted mentors, campus counselors, or medical professionals.
              </p>
            </div>
          </div>

          <div className="wellness-artwork-anchor-pill">
            <HeartIcon size={16} />
            <span>Perspective &amp; Self-Worth Re-anchoring</span>
          </div>
        </section>

        {/* ── Section 8: Academic Return CTA ── */}
        <section className="wellness-cta-section">
          <div className="wellness-cta-container">
            <p className="wellness-section-kicker">Back to Exam Prep</p>
            <h2 className="wellness-cta-heading">Ready to Return to Your Studies?</h2>
            <p className="wellness-cta-subheading">
              Now that your mind is centered and your physiology is grounded, take this clarity back to your coursework with focused determination.
            </p>

            <div className="wellness-cta-grid">
              <Link to="/books" className="wellness-cta-tile wellness-cta-tile--primary">
                <div className="wellness-cta-tile-icon">
                  <BookOpenIcon size={24} />
                </div>
                <div className="wellness-cta-tile-content">
                  <strong className="wellness-cta-tile-title">Textbooks &amp; Notes</strong>
                  <span className="wellness-cta-tile-desc">Curated BCA, DCA &amp; PGDCA semester books</span>
                </div>
                <ArrowRightIcon size={18} className="wellness-cta-tile-arrow" />
              </Link>

              <Link to="/questions" className="wellness-cta-tile">
                <div className="wellness-cta-tile-icon">
                  <SparklesIcon size={24} />
                </div>
                <div className="wellness-cta-tile-content">
                  <strong className="wellness-cta-tile-title">Question Bank</strong>
                  <span className="wellness-cta-tile-desc">Solved exam papers &amp; recurring topics</span>
                </div>
                <ArrowRightIcon size={18} className="wellness-cta-tile-arrow" />
              </Link>

              <Link to="/programming-solutions" className="wellness-cta-tile">
                <div className="wellness-cta-tile-icon">
                  <ArrowRightIcon size={24} />
                </div>
                <div className="wellness-cta-tile-content">
                  <strong className="wellness-cta-tile-title">Programming Solutions</strong>
                  <span className="wellness-cta-tile-desc">C, C++, Java, Python lab programs &amp; notes</span>
                </div>
                <ArrowRightIcon size={18} className="wellness-cta-tile-arrow" />
              </Link>
            </div>

            <div className="wellness-closing-banner">
              <p className="wellness-closing-note">
                <strong className="brand-name">ExamFobiya</strong> Academic Companion: Study smart, rest intentionally, and remember that consistent preparation triumphs over last-minute panic.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
