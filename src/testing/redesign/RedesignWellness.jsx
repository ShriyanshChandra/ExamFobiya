import React, { useEffect, useState } from 'react';
import {
  ActivityIcon,
  BookOpenIcon,
  ClockIcon,
  CompassIcon,
  DropletIcon,
  EyeIcon,
  HeartIcon,
  MoonIcon,
  ShieldAlertIcon,
  WindIcon,
} from '../../pages/wellness/WellnessIcons';
import wellnessHeroImg from '../../assets/wellness/wellness-hero.jpg';
import perspectiveCalmImg from '../../assets/wellness/perspective-calm.jpg';
import screenBalanceImg from '../../assets/wellness/screen-balance.jpg';
import studyBreakImg from '../../assets/wellness/study-break.jpg';
import postureGuideImg from '../../assets/wellness/posture-guide.jpg';
import sleepRoutineImg from '../../assets/wellness/sleep-routine.jpg';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWellness.css';

const OVERVIEW_PILLARS = [
  {
    index: '01',
    id: 'mental-health',
    title: 'Mental Health',
    summary: 'Notice overwhelm early, keep exams in perspective, and drop the guilt around resting.',
  },
  {
    index: '02',
    id: 'screen-time',
    title: 'Screen Balance',
    summary: 'Protect your eyes and focus from nonstop phone, laptop, and late-night display exposure.',
  },
  {
    index: '03',
    id: 'study-breaks',
    title: 'Study Breaks',
    summary: 'Step away regularly so your brain can process, organize, and retain what you studied.',
  },
  {
    index: '04',
    id: 'posture-eye-distance',
    title: 'Posture & Sleep',
    summary: 'Keep your spine upright, neck aligned, eyes at safe distance, and nights screen-free.',
  },
];

const CHAPTER_NAV = [
  { id: 'mental-health', label: 'Mental Health' },
  { id: 'screen-time', label: 'Screen Balance' },
  { id: 'study-breaks', label: 'Study Breaks' },
  { id: 'posture-eye-distance', label: 'Posture & Distance' },
  { id: 'sleep-care', label: 'Sleep & Care' },
];

const MENTAL_HABITS = [
  {
    title: 'Put Racing Thoughts on Paper',
    text: 'Keep a plain sheet next to your notebook. When a worry or unrelated task interrupts your focus, write it down in one short line so your mind does not keep repeating it.',
  },
  {
    title: 'Shrink the Horizon to One Topic',
    text: 'Looking at an entire semester syllabus at once triggers freeze and dread. Choose one chapter, one past question, or one small problem and let that be enough for the current hour.',
  },
  {
    title: 'Drop Comparison During Prep',
    text: 'Everyone learns at a different pace and revises differently. Hearing how many hours someone else studied rarely tells you how well they understood or rested.',
  },
  {
    title: 'Stay Connected to Real People',
    text: 'Long days alone in one room make small worries feel overwhelming. Eat meals with family, talk honestly with a close friend, or check in with a mentor when stress starts building.',
  },
];

const BREATH_PHASES = [
  {
    step: '01',
    label: 'Inhale Slowly',
    duration: '4 sec',
    detail: 'Breathe in gently through your nose without lifting your shoulders.',
  },
  {
    step: '02',
    label: 'Hold Lightly',
    duration: '4 sec',
    detail: 'Keep your jaw and neck relaxed; let the breath settle calmly.',
  },
  {
    step: '03',
    label: 'Exhale Smoothly',
    duration: '4 sec',
    detail: 'Let the air leave slowly through your mouth or nose in one steady stream.',
  },
  {
    step: '04',
    label: 'Pause Quietly',
    duration: '4 sec',
    detail: 'Wait four quiet seconds before the next breath; repeat three or four times.',
  },
];

const SCREEN_HABITS = [
  {
    title: 'Shift Reading & Revision to Paper',
    text: 'Whenever possible, read printed notes, sketch flowcharts by hand, or trace code logic in a notebook so part of your study day happens away from bright glass.',
    icon: BookOpenIcon,
  },
  {
    title: 'Keep Your Phone Out of Arm Reach',
    text: 'Even a silent screen lighting up beside your keyboard pulls attention away. Leaving your phone across the room removes dozens of unconscious interruptions every hour.',
    icon: CompassIcon,
  },
  {
    title: 'Practice the 20-20-20 Eye Rule',
    text: 'Every 20 minutes of reading or coding, lift your gaze and focus on something roughly 20 feet away for 20 seconds. It relaxes focusing muscles and cuts eye soreness.',
    icon: EyeIcon,
  },
  {
    title: 'Set a Pre-Sleep Screen Curfew',
    text: 'Close laptops and put your phone away 45 to 60 minutes before bed. Bright evening screens trick your brain into staying alert and fragment deep sleep.',
    icon: MoonIcon,
  },
];

const SCREEN_COMPARISONS = {
  drains: [
    'Keeping ten distracting browser tabs open beside a single PDF or code editor',
    'Switching straight from study screens to short-form social feeds during breaks',
    'Reading on full screen brightness in a dark room late at night',
    'Looking downward at a low laptop screen for hours without raising your posture',
  ],
  protects: [
    'Keeping only the current textbook, editor, or question paper open on screen',
    'Taking completely screen-free pauses between focus blocks to rest your eyes',
    'Using soft warm room lighting behind your monitor and comfortable screen contrast',
    'Elevating your screen closer to eye level and using paper for quick summaries',
  ],
};

const BREAK_RHYTHM = [
  {
    window: '40 to 50 min',
    stage: 'Steady Study Block',
    detail: 'Focus on one unit, algorithm, or past-year paper at a calm pace without juggling messages or extra tabs.',
  },
  {
    window: '5 to 10 min',
    stage: 'Screen-Free Reset',
    detail: 'Stand up immediately, drink water, roll your shoulders back, look out a window, and give your eyes total rest from displays.',
  },
  {
    window: '30 to 45 min',
    stage: 'Deep Recovery After 3 Blocks',
    detail: 'Step out of the study space for a proper meal, daylight walk, or unhurried rest before deciding whether another block makes sense.',
  },
];

const REAL_VS_FAKE_BREAKS = {
  real: [
    'Standing up, stretching your neck and upper back, and walking around the room',
    'Drinking a full glass of water or having a quiet cup of tea away from your desk',
    'Stepping near a window or balcony to look at distant trees, sky, or street movement',
    'Closing your eyes for three quiet minutes to let mental noise settle',
  ],
  fake: [
    'Scrolling social feeds, reels, or short videos while still slumped in your chair',
    'Reading anxious exam group chats that multiply stress during a supposed pause',
    'Switching from a textbook PDF to news headlines, games, or messaging apps',
    'Checking the clock every sixty seconds and feeling guilty for stepping away',
  ],
};

const POSTURE_METRICS = [
  {
    window: '50 to 70 cm',
    stage: 'Eye-to-Screen Distance',
    detail: 'Sit roughly one full arm length away from your monitor or laptop. If small text makes you lean forward, zoom in slightly instead of pulling closer.',
  },
  {
    window: 'Eye Level',
    stage: 'Neutral Neck & Chin',
    detail: 'Keep your ears stacked above your shoulders with the top third of your screen near eye height so your gaze tilts down gently by 10 to 15 degrees.',
  },
  {
    window: '90 Degrees',
    stage: 'Chair, Elbows & Feet',
    detail: 'Rest your lower back against the chair support, keep forearms level with the desk at around 90 degrees, and plant both feet flat on the floor.',
  },
];

const POSTURE_HABITS = [
  {
    title: 'Elevate Your Laptop to Eye Height',
    text: 'Looking downward at a laptop placed flat on a low desk pulls your head forward and strains your upper neck. Raise it on a stand or sturdy books and pair a keyboard when possible.',
  },
  {
    title: 'Keep Ears Stacked Over Shoulders',
    text: 'Even shifting your head a few centimeters forward multiplies tension along your neck and upper back. Gently tuck your chin back so your head stays balanced.',
  },
  {
    title: 'Support Your Lower Back',
    text: 'Sit all the way back in your chair instead of perching on the front edge. If your chair lacks lumbar support, place a small firm cushion or folded towel behind your lower back.',
  },
  {
    title: 'Zoom Text Instead of Leaning In',
    text: 'Leaning toward small code or textbook PDFs rounds your shoulders quickly. Increasing page zoom keeps text clear from a comfortable arm-length viewing distance.',
  },
];

const DAILY_BODY_BASICS = [
  {
    label: 'Sleep 7 to 8 Hours',
    detail: 'Memory settles during deep sleep. Staying up until 3 AM slows recall and makes simple exam questions feel confusing.',
    icon: MoonIcon,
  },
  {
    label: 'Keep Water Nearby',
    detail: 'Even mild dehydration quietly causes afternoon sluggishness and headaches. Take steady sips across every study block.',
    icon: DropletIcon,
  },
  {
    label: 'Step Into Natural Daylight',
    detail: 'Spending 15 minutes outdoors or beside natural daylight during the day boosts alertness and helps your body fall asleep more easily at night.',
    icon: CompassIcon,
  },
];

const PAUSE_SIGNALS = [
  'Several nights in a row of broken sleep or noticeably lost appetite',
  'Persistent tightness in your chest, trembling, or feeling frozen over simple pages',
  'Withdrawing completely from friends, family, and ordinary daily routines',
  'Feeling as though one exam grade decides your entire future or personal worth',
];

const RedesignWellness = () => {
  const [activeChapter, setActiveChapter] = useState('mental-health');
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhaseIndex, setBreathPhaseIndex] = useState(0);

  useSEO({
    title: 'Wellness & Health — ExamFobiya 3.0 Preview',
    description:
      'Redesigned calm reading guide on mental health, screen time balance, study breaks, posture, and sleep.',
    path: REDESIGN_ROUTES.wellness,
    noindex: true,
    nofollow: true,
  });

  useEffect(() => {
    if (!breathingActive) {
      setBreathPhaseIndex(0);
      return undefined;
    }
    const interval = window.setInterval(() => {
      setBreathPhaseIndex((prev) => (prev + 1) % BREATH_PHASES.length);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [breathingActive]);

  return (
    <RedesignShell>
      <article className="ef-well-page" aria-label="Student Wellness and Health Reading Guide">
        {/* Hero Band */}
        <header className="ef-well-hero">
          <div className="ef-container-wide ef-well-hero-grid">
            <div>
              <div className="ef-well-hero-meta">
                <span className="ef-pill ef-pill-accent">Student Wellness &amp; Health</span>
                <span className="ef-well-hero-note">Quiet Reading Guide</span>
              </div>
              <h1 className="ef-well-hero-title">
                Care for Your Mind, Ease Screen Overload, and Let Yourself Take Real Breaks
              </h1>
              <p className="ef-well-hero-lead">
                Good preparation is not built by staring at a glowing screen for six straight hours until you feel numb. This page is meant simply for unhurried reading — a quiet reminder on how to protect your mental health, cut back on excessive screen time, and use real study breaks to keep your mind clear.
              </p>

              <div className="ef-well-pillars-grid">
                {OVERVIEW_PILLARS.map((pillar) => (
                  <a
                    key={pillar.index}
                    href={`#${pillar.id}`}
                    className="ef-well-pillar-card"
                    onClick={() => setActiveChapter(pillar.id)}
                  >
                    <span className="ef-well-pillar-index">{pillar.index}</span>
                    <h2>{pillar.title}</h2>
                    <p>{pillar.summary}</p>
                  </a>
                ))}
              </div>
            </div>

            <figure className="ef-well-figure">
              <div className="ef-well-figure-frame ef-well-figure-frame--hero">
                <img
                  src={wellnessHeroImg}
                  alt="Student studying calmly by a sunlit window with notebook and warm desk lamp"
                  className="ef-well-figure-img"
                  loading="eager"
                />
              </div>
              <figcaption className="ef-well-figure-caption">
                Balanced study routines pair steady effort with daylight, offline notebooks, and unhurried rest.
              </figcaption>
            </figure>
          </div>
        </header>

        {/* Sticky Chapter Jump Strip */}
        <nav className="ef-well-toc-strip" aria-label="Wellness guide sections">
          <div className="ef-container-wide ef-well-toc-inner">
            <div className="ef-well-toc-links">
              {CHAPTER_NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`ef-well-toc-link${activeChapter === item.id ? ' is-active' : ''}`}
                  onClick={() => setActiveChapter(item.id)}
                >
                  {item.label}
                </a>
              ))}
            </div>
            <span className="ef-well-read-time">5 min calm read</span>
          </div>
        </nav>

        {/* Chapter 1: Mental Health */}
        <section id="mental-health" className="ef-well-chapter" aria-labelledby="ef-well-mh-title">
          <div className="ef-container-wide">
            <div className="ef-well-chapter-head">
              <span className="ef-well-kicker">
                <HeartIcon size={14} />
                <span>Mental Health</span>
              </span>
              <h2 id="ef-well-mh-title" className="ef-well-chapter-title">
                Your Mind Needs Calm Stability, Not Constant Pressure
              </h2>
            </div>

            <div className="ef-well-split">
              <div className="ef-well-prose">
                <p>
                  Study stress rarely arrives all at once. More often it creeps in quietly: you begin rereading the same paragraph three times without remembering a line, feel guilty the moment you close your textbook, or measure your worth by how tired you look at the end of the day.
                </p>
                <p>
                  When your nervous system stays on high alert for days, memory and clear thinking are the first things to shrink. Treating your mental health gently is not lowering your standards — it is how you keep the clarity needed to actually understand what you are studying.
                </p>
                <blockquote className="ef-well-pullquote">
                  An exam measures how much of a syllabus you recalled in three hours on one afternoon. It never measures your intelligence, your character, or the life you are capable of building.
                </blockquote>
              </div>

              <figure className="ef-well-figure">
                <div className="ef-well-figure-frame">
                  <img
                    src={perspectiveCalmImg}
                    alt="Calm student sitting with warm tea looking out at quiet morning mountains"
                    className="ef-well-figure-img"
                    loading="lazy"
                  />
                </div>
                <figcaption className="ef-well-figure-caption">
                  Stepping back mentally for a few minutes restores perspective when exam worries begin feeling larger than life.
                </figcaption>
              </figure>
            </div>

            <div className="ef-well-cards-grid">
              {MENTAL_HABITS.map((habit) => (
                <div key={habit.title} className="ef-well-card">
                  <h3>{habit.title}</h3>
                  <p>{habit.text}</p>
                </div>
              ))}
            </div>

            <div className="ef-well-breath-panel">
              <div className="ef-well-breath-head">
                <div className="ef-well-breath-head-copy">
                  <span className="ef-well-icon-chip">
                    <WindIcon size={17} />
                  </span>
                  <div>
                    <h3>A Quiet One-Minute Reset When Stress Spikes</h3>
                    <p>
                      If your heart starts racing over a difficult chapter or upcoming test, follow this 4-4-4-4 rhythm slowly before returning to your page.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={`ef-btn ${breathingActive ? 'ef-btn-primary' : 'ef-btn-outline'} ef-btn-sm`}
                  onClick={() => setBreathingActive((v) => !v)}
                >
                  {breathingActive ? 'Stop Guided Pace' : 'Start Guided Pace'}
                </button>
              </div>

              <div className="ef-well-breath-grid">
                {BREATH_PHASES.map((phase, idx) => {
                  const isActive = breathingActive && breathPhaseIndex === idx;
                  return (
                    <div
                      key={phase.step}
                      className={`ef-well-breath-step${isActive ? ' is-active' : ''}`}
                    >
                      <div className="ef-well-step-top">
                        <span className="ef-well-step-idx">{phase.step}</span>
                        <span className="ef-well-step-dur">{phase.duration}</span>
                      </div>
                      <strong>{phase.label}</strong>
                      <p>{phase.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 2: Screen Balance */}
        <section id="screen-time" className="ef-well-chapter ef-well-chapter--tinted" aria-labelledby="ef-well-st-title">
          <div className="ef-container-wide">
            <div className="ef-well-chapter-head">
              <span className="ef-well-kicker">
                <EyeIcon size={14} />
                <span>Screen Time Balance</span>
              </span>
              <h2 id="ef-well-st-title" className="ef-well-chapter-title">
                Avoid Too Much Screen Time So Your Eyes and Attention Can Recover
              </h2>
            </div>

            <div className="ef-well-split ef-well-split--reverse">
              <figure className="ef-well-figure">
                <div className="ef-well-figure-frame">
                  <img
                    src={screenBalanceImg}
                    alt="Sunlit wooden study desk with a closed laptop, phone placed away on a shelf, and open paper textbook and notebook"
                    className="ef-well-figure-img"
                    loading="lazy"
                  />
                </div>
                <figcaption className="ef-well-figure-caption">
                  Closing the laptop for paper revision, keeping your phone across the room, and sitting near daylight relieve continuous eye strain.
                </figcaption>
              </figure>

              <div className="ef-well-prose">
                <p>
                  Modern students carry a hidden double load of screen hours. You read PDFs, watch lectures, write code, and check assignments on a screen — and then pick up your phone to relax on yet another screen. Because your eyes and attention never get a true change of environment, mental exhaustion builds much faster than it used to.
                </p>
                <p>
                  Dry or aching eyes, mild tension headaches behind your forehead, stiff shoulders, and restless sleep are everyday signs that your screen time has outpaced your recovery. Cutting down unnecessary screen exposure gives your brain breathing room and brings back deeper concentration.
                </p>
              </div>
            </div>

            <div className="ef-well-cards-grid">
              {SCREEN_HABITS.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div key={item.title} className="ef-well-card">
                    <div className="ef-well-card-head">
                      <span className="ef-well-icon-chip">
                        <IconComponent size={17} />
                      </span>
                      <h3>{item.title}</h3>
                    </div>
                    <p>{item.text}</p>
                  </div>
                );
              })}
            </div>

            <div className="ef-well-compare-grid">
              <div className="ef-well-compare-card ef-well-compare-card--caution">
                <h3>Habits That Compound Screen Fatigue</h3>
                <ul className="ef-well-list">
                  {SCREEN_COMPARISONS.drains.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="ef-well-compare-card ef-well-compare-card--good">
                <h3>Simple Swaps That Protect Focus</h3>
                <ul className="ef-well-list">
                  {SCREEN_COMPARISONS.protects.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 3: Necessary Study Breaks */}
        <section id="study-breaks" className="ef-well-chapter" aria-labelledby="ef-well-sb-title">
          <div className="ef-container-wide">
            <div className="ef-well-chapter-head">
              <span className="ef-well-kicker">
                <ClockIcon size={14} />
                <span>Necessary Study Breaks</span>
              </span>
              <h2 id="ef-well-sb-title" className="ef-well-chapter-title">
                Taking Breaks Is Necessary for Memory — Not Time Taken Away from Studying
              </h2>
            </div>

            <div className="ef-well-split">
              <div className="ef-well-prose">
                <p>
                  Many students treat breaks like a reward you only earn after finishing an entire subject. In reality, your brain cannot absorb complex material continuously for hours without pausing. After roughly 45 to 50 minutes of heavy reading or debugging, focus narrows and you slip into passive staring — looking at notes while very little actually sticks.
                </p>
                <p>
                  Short, intentional pauses do the opposite of slowing you down. When you step away from your desk for a few minutes, your brain quietly sorts and links what you just read so you return sharper for the next session. Two focused blocks separated by real rest almost always beat four exhausted hours at the same chair.
                </p>
                <blockquote className="ef-well-pullquote">
                  Rest is not a break from learning — it is the quiet half of learning where your brain sorts, stabilizes, and holds onto what you read.
                </blockquote>
              </div>

              <figure className="ef-well-figure">
                <div className="ef-well-figure-frame">
                  <img
                    src={studyBreakImg}
                    alt="College student standing by an open sunlit window holding a glass of water during a calm screen-free study break"
                    className="ef-well-figure-img"
                    loading="lazy"
                  />
                </div>
                <figcaption className="ef-well-figure-caption">
                  Stepping up from your desk for water, daylight, and a screen-free view out the window resets attention cleanly.
                </figcaption>
              </figure>
            </div>

            <div className="ef-well-metrics-grid">
              {BREAK_RHYTHM.map((block) => (
                <div key={block.stage} className="ef-well-metric-card">
                  <div className="ef-well-metric-window">{block.window}</div>
                  <h3>{block.stage}</h3>
                  <p>{block.detail}</p>
                </div>
              ))}
            </div>

            <div className="ef-well-compare-grid">
              <div className="ef-well-compare-card ef-well-compare-card--good">
                <h3>What Counts as a Real Study Break</h3>
                <ul className="ef-well-list">
                  {REAL_VS_FAKE_BREAKS.real.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="ef-well-compare-card ef-well-compare-card--caution">
                <h3>What Only Feels Like a Break</h3>
                <ul className="ef-well-list">
                  {REAL_VS_FAKE_BREAKS.fake.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 4: Posture & Eye Distance */}
        <section id="posture-eye-distance" className="ef-well-chapter ef-well-chapter--tinted" aria-labelledby="ef-well-pos-title">
          <div className="ef-container-wide">
            <div className="ef-well-chapter-head">
              <span className="ef-well-kicker">
                <ActivityIcon size={14} />
                <span>Posture &amp; Eye Distance</span>
              </span>
              <h2 id="ef-well-pos-title" className="ef-well-chapter-title">
                How to Sit, Keep Your Neck Aligned, and Distance Your Eyes from the Screen
              </h2>
            </div>

            <div className="ef-well-split ef-well-split--reverse">
              <figure className="ef-well-figure">
                <div className="ef-well-figure-frame">
                  <img
                    src={postureGuideImg}
                    alt="Side profile of a student sitting upright in a supportive chair with ears aligned over shoulders, elevated laptop at eye level and arm length away, elbows and knees near 90 degrees, and feet flat on the floor"
                    className="ef-well-figure-img"
                    loading="lazy"
                  />
                </div>
                <figcaption className="ef-well-figure-caption">
                  Sit back with lower back supported, ears over relaxed shoulders, knees and elbows near 90 degrees, and the screen at eye height roughly an arm&apos;s length away.
                </figcaption>
              </figure>

              <div className="ef-well-prose">
                <p>
                  Long reading or coding sessions put quiet strain on your neck, shoulders, and eyes when your desk height forces you to hunch forward. Proper sitting posture keeps breathing relaxed and stops soreness from pulling your concentration off your work.
                </p>
                <p>
                  Sit all the way back so the chair supports your lower spine, plant both feet flat on the floor with knees near 90 degrees, and keep your elbows resting loosely by your sides. Just as importantly, keep your ears aligned directly over your shoulders with a level chin instead of leaning your head forward — and position your screen roughly 50 to 70 cm (an arm&apos;s length) away with its top third near eye level.
                </p>
                <blockquote className="ef-well-pullquote">
                  Bring the screen up to your eyes rather than dropping your neck down to the screen. Your shoulders and eyes will both feel noticeably lighter by evening.
                </blockquote>
              </div>
            </div>

            <div className="ef-well-metrics-grid">
              {POSTURE_METRICS.map((metric) => (
                <div key={metric.stage} className="ef-well-metric-card">
                  <div className="ef-well-metric-window">{metric.window}</div>
                  <h3>{metric.stage}</h3>
                  <p>{metric.detail}</p>
                </div>
              ))}
            </div>

            <div className="ef-well-cards-grid">
              {POSTURE_HABITS.map((item) => (
                <div key={item.title} className="ef-well-card">
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 5: Sleep & Everyday Care */}
        <section id="sleep-care" className="ef-well-chapter ef-well-chapter--last" aria-labelledby="ef-well-sl-title">
          <div className="ef-container-wide">
            <div className="ef-well-chapter-head">
              <span className="ef-well-kicker">
                <MoonIcon size={14} />
                <span>Sleep &amp; Everyday Care</span>
              </span>
              <h2 id="ef-well-sl-title" className="ef-well-chapter-title">
                Protect Your Sleep, Body, and Know When to Close the Books
              </h2>
            </div>

            <div className="ef-well-split">
              <div className="ef-well-prose">
                <p>
                  Mental clarity, eye comfort, and steady concentration all rest on ordinary physical habits. Pulling an all-nighter before a morning exam weakens recall far more than stopping an hour earlier for proper sleep. Deep sleep is when your brain strengthens the pathways you worked hard to build during the day.
                </p>

                <div className="ef-well-basics-stack">
                  {DAILY_BODY_BASICS.map((item) => {
                    const IconComponent = item.icon;
                    return (
                      <div key={item.label} className="ef-well-basic-row">
                        <span className="ef-well-icon-chip">
                          <IconComponent size={17} />
                        </span>
                        <div>
                          <strong>{item.label}</strong>
                          <p>{item.detail}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <figure className="ef-well-figure">
                <div className="ef-well-figure-frame">
                  <img
                    src={sleepRoutineImg}
                    alt="Quiet evening bedroom with warm bedside lamp and physical book instead of screens"
                    className="ef-well-figure-img"
                    loading="lazy"
                  />
                </div>
                <figcaption className="ef-well-figure-caption">
                  Ending the evening with calm lighting and zero screens helps deep sleep lock in what you learned.
                </figcaption>
              </figure>
            </div>

            <div className="ef-well-care-grid">
              <div className="ef-well-signals-card">
                <h3>Signs It Is Time to Pause and Reach Out</h3>
                <p className="ef-well-signals-lead">
                  Studying hard should feel challenging at times, never unbearable. If you notice any of these signs, step away from your desk and talk with someone you trust:
                </p>
                <ul className="ef-well-list">
                  {PAUSE_SIGNALS.map((signal) => (
                    <li key={signal}>{signal}</li>
                  ))}
                </ul>
              </div>

              <aside className="ef-well-disclaimer-card" aria-label="Reading guide disclaimer">
                <div className="ef-well-disclaimer-head">
                  <ShieldAlertIcon size={17} />
                  <span>Educational Reading Note</span>
                </div>
                <p>
                  This page offers general everyday reflections on student mental well-being, reducing excessive screen time, and taking healthy study breaks. It is written strictly for reading and reflection, not as medical or clinical advice. Whenever stress feels persistent or heavy, please speak openly with family, trusted teachers, campus counselors, or a qualified healthcare professional.
                </p>
              </aside>
            </div>

            <footer className="ef-well-signoff">
              <p style={{ margin: 0 }}>
                <strong className="ef-brand-wordmark">ExamFobiya</strong> — Study steadily, give your eyes time off screens, and never hesitate to rest when your mind asks for air.
              </p>
            </footer>
          </div>
        </section>
      </article>
    </RedesignShell>
  );
};

export default RedesignWellness;
