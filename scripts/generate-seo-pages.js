import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '../dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('[SEO Generator] Error: dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');

const SITE_NAME = 'ExamFobiya';
const SITE_URL = 'https://www.examfobiya.com';

const routes = [
  {
    path: '/books',
    title: 'Browse BCA, DCA & PGDCA Textbooks & Guides',
    description: 'Browse and discover BCA, DCA, and PGDCA textbooks. Filter by course, semester, and search by title or author.',
    keywords: 'BCA books, DCA books, PGDCA books, computer science textbooks, university study materials, semester books, BCA syllabus books',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#2575fc;">Library Catalog</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Browse BCA, DCA &amp; PGDCA Books</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Explore our complete digital library of textbooks, syllabus guides, reference manuals, and semester notes for Bachelor of Computer Applications (BCA), DCA, and PGDCA degree and diploma programs.</p>
        </header>
        <section style="margin-bottom:2rem;background:#f8fafc;padding:1.5rem;border-radius:1rem;border:1px solid #e2e8f0;">
          <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:1rem;color:#0f172a;">Available Courses &amp; Semesters</h2>
          <ul style="line-height:2;color:#334155;padding-left:1.25rem;">
            <li><strong>BCA (Bachelor of Computer Applications):</strong> 1st to 8th Semester Textbooks, C Programming, Data Structures, DBMS, Java, Web Development, and Computer Architecture.</li>
            <li><strong>DCA (Diploma in Computer Applications):</strong> PC Packages, Fundamentals of Computers, Operating Systems, and MS Office Suite.</li>
            <li><strong>PGDCA (Post Graduate Diploma in Computer Applications):</strong> Advanced Programming, Database Management Systems, System Analysis, and Network Security.</li>
          </ul>
        </section>
      </main>
    `
  },
  {
    path: '/programming-solutions',
    title: 'Programming Solutions for BCA, DCA & PGDCA',
    description: 'Access verified programming solutions with source code and compilation guides for BCA, DCA, and PGDCA in C, C++, Java, Python, and C#.',
    keywords: 'programming solutions, BCA practical code, C programming solutions, Python solutions, Java university solutions, C++ code examples, C# lab programs',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#2575fc;">Code Repository</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Programming Solutions for BCA, DCA &amp; PGDCA</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Access verified, tested programming solutions and university lab assignment implementations with step-by-step compilation, input/output examples, and execution instructions.</p>
        </header>
        <section style="margin-bottom:2rem;background:#f8fafc;padding:1.5rem;border-radius:1rem;border:1px solid #e2e8f0;">
          <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:1rem;color:#0f172a;">Supported Programming Languages &amp; Topics</h2>
          <ul style="line-height:2;color:#334155;padding-left:1.25rem;">
            <li><strong>C Programming:</strong> Variables, control statements, pointers, dynamic memory allocation, structures, and file management.</li>
            <li><strong>C++:</strong> Object-oriented programming, classes, objects, constructor/destructor, operator overloading, and inheritance.</li>
            <li><strong>Java:</strong> Class hierarchies, multithreading, exception handling, interfaces, and Java Collections framework.</li>
            <li><strong>Python:</strong> Core syntax, lists, dictionaries, string manipulations, file parsing, and algorithmic problem solving.</li>
            <li><strong>C#:</strong> .NET fundamentals, Windows Forms development, event handlers, and LINQ queries.</li>
          </ul>
        </section>
      </main>
    `
  },
  {
    path: '/solved-pyqs',
    title: "Solved PYQ's for BCA, DCA & PGDCA",
    description: "Browse text-based solved previous year questions (Solved PYQ's) and answers for BCA, DCA, and PGDCA courses organized by year, subject, and course.",
    keywords: "solved PYQs, solved previous year questions, BCA solved questions, DCA solved questions, PGDCA solved questions, university exam answers",
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#2575fc;">Solved Question Bank</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Solved PYQ&#39;s for BCA, DCA &amp; PGDCA</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Review text-based solved previous year questions and structured exam answers for BCA, DCA, and PGDCA subjects filtered by course, year, and subject.</p>
        </header>
      </main>
    `
  },
  {
    path: '/questions',
    title: 'BCA, DCA & PGDCA Previous Year Questions',
    description: 'Find previous year question papers for BCA, DCA, and PGDCA courses. Filter by course, year, and subject with PDF previews.',
    keywords: 'previous year questions, BCA question papers, DCA question papers, PGDCA exam questions, university question papers, semester question bank',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#2575fc;">Exam Archive</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">BCA, DCA &amp; PGDCA Previous Year Questions</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Download and review university semester previous year question papers (PYQs). Filter by academic year, course, and subject to prepare effectively for your semester examinations.</p>
        </header>
        <section style="margin-bottom:2rem;background:#f8fafc;padding:1.5rem;border-radius:1rem;border:1px solid #e2e8f0;">
          <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:1rem;color:#0f172a;">Question Papers by Course</h2>
          <ul style="line-height:2;color:#334155;padding-left:1.25rem;">
            <li><strong>BCA Question Papers:</strong> 1st, 2nd, 3rd, 4th, 5th, 6th, 7th, and 8th semester university examination papers.</li>
            <li><strong>DCA Question Papers:</strong> Complete semester and annual question papers for all diploma subjects.</li>
            <li><strong>PGDCA Question Papers:</strong> Postgraduate diploma question papers covering programming, database, and system architecture.</li>
          </ul>
        </section>
      </main>
    `
  },
  {
    path: '/wellness',
    title: 'Wellness & Health Guide - Mental Health, Screen Balance, Posture & Study Breaks',
    description: 'A calm reading guide for students on caring for mental health during exams, avoiding excessive screen time, sitting posture and eye-to-screen distance, and taking regular study breaks.',
    keywords: 'student mental health, avoid too much screen time, importance of study breaks, sitting posture for students, eye to screen distance, neck alignment, healthy study habits',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#1d4ed8;">Quiet Reading Guide</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Student Wellness &amp; Health Guide</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:900px;">A calm editorial reading guide for BCA, DCA, and PGDCA students covering how to protect mental health during exam preparation, avoid excessive screen time, maintain healthy sitting posture and eye-to-screen distance, and build necessary study breaks into daily routines.</p>
        </header>
        <section style="margin-bottom:2rem;background:#f8fafc;padding:1.5rem;border-radius:1rem;border:1px solid #e2e8f0;">
          <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:1rem;color:#0f172a;">Guide Sections</h2>
          <ul style="line-height:2;color:#334155;padding-left:1.25rem;">
            <li><strong>Mental Health:</strong> Recognizing silent burnout, keeping exams in perspective, practical mental habits, and a calm one-minute breathing reset.</li>
            <li><strong>Screen Time Balance:</strong> Shifting revision onto paper, phone distance, the 20-20-20 eye habit, and setting a pre-sleep screen curfew.</li>
            <li><strong>Necessary Study Breaks:</strong> Why breaks strengthen memory consolidation, sustainable study cadence, and real rest vs. fake scrolling breaks.</li>
            <li><strong>Posture &amp; Eye Distance:</strong> How to sit upright with back and foot support, neutral neck alignment, and maintaining 50 to 70 cm (arm-length) eye-to-screen distance.</li>
            <li><strong>Sleep &amp; Everyday Care:</strong> Restorative sleep, hydration, natural daylight, pause signals, and educational reading notice.</li>
          </ul>
        </section>
      </main>
    `
  },
  {
    path: '/about',
    title: 'About Us',
    description: 'Learn about ExamFobiya — our mission to empower computer science students with free textbooks, question papers, and programming solutions.',
    keywords: 'about ExamFobiya, computer science education, free textbooks, student resources, university exam preparation',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <span style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#2575fc;">Our Mission</span>
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">About ExamFobiya</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">ExamFobiya is dedicated to eliminating exam anxiety by providing students with organized, high-quality textbooks, past exam papers, and tested programming solutions for BCA, DCA, and PGDCA courses.</p>
        </header>
      </main>
    `
  },
  {
    path: '/login',
    title: 'Login',
    description: 'Sign in to your ExamFobiya account to save notes, download university question papers, and access programming solutions.',
    keywords: 'ExamFobiya login, sign in, student account, study portal access',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Sign in to ExamFobiya</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Access your saved study materials, notes, and previous year question paper downloads.</p>
        </header>
      </main>
    `
  },
  {
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'Privacy Policy for ExamFobiya — learn how we protect your personal information and maintain user privacy.',
    keywords: 'ExamFobiya privacy policy, data protection, student privacy',
    bodyContent: `
      <main class="seo-shell-container" style="max-width:1200px;margin:0 auto;padding:2rem 1.5rem;font-family:Nunito,Quicksand,-apple-system,sans-serif;color:#182848;">
        <header style="margin-bottom:2rem;">
          <h1 style="font-size:2.25rem;font-weight:800;margin:0.5rem 0 1rem;color:#0f172a;">Privacy Policy</h1>
          <p style="font-size:1.125rem;line-height:1.7;color:#475569;max-width:800px;">Your privacy is critically important to us. Learn how ExamFobiya collects, uses, and safeguards your information.</p>
        </header>
      </main>
    `
  }
];

let generatedCount = 0;

for (const route of routes) {
  const fullTitle = `${route.title} | ${SITE_NAME}`;
  const canonicalUrl = `${SITE_URL}${route.path}`;

  let routeHtml = baseHtml;

  // Replace <title>
  routeHtml = routeHtml.replace(/<title>.*?<\/title>/i, `<title>${fullTitle}</title>`);

  // Replace <meta name="description" ...>
  routeHtml = routeHtml.replace(
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${route.description}" />`
  );

  // Replace <meta name="keywords" ...>
  if (route.keywords) {
    routeHtml = routeHtml.replace(
      /<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="keywords" content="${route.keywords}" />`
    );
  }

  // Replace canonical <link rel="canonical" ...>
  routeHtml = routeHtml.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );

  // Replace og:title, og:description, og:url
  routeHtml = routeHtml.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${fullTitle}" />`
  );
  routeHtml = routeHtml.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${route.description}" />`
  );
  routeHtml = routeHtml.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );

  // Replace twitter:title, twitter:description
  routeHtml = routeHtml.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:title" content="${fullTitle}" />`
  );
  routeHtml = routeHtml.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:description" content="${route.description}" />`
  );

  // Replace root interior with pre-rendered semantic HTML shell
  routeHtml = routeHtml.replace(
    /<div id=["']root["']>.*?<\/div>/s,
    `<div id="root">${route.bodyContent}</div>`
  );

  // Create target directory in dist
  const targetDir = path.join(DIST_DIR, route.path.replace(/^\//, ''));
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), routeHtml, 'utf-8');
  generatedCount++;
  console.log(`[SEO Generator] Generated static pre-rendered route: ${route.path}/index.html`);
}

console.log(`[SEO Generator] Successfully generated ${generatedCount} SEO static route files in dist/`);

