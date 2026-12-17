require('dotenv').config(); // MUST BE FIRST - Load env before other modules
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

// Initialize Firebase Admin SDK
try {
    let serviceAccount;
    const localServiceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = typeof process.env.FIREBASE_SERVICE_ACCOUNT === 'string'
            ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
            : process.env.FIREBASE_SERVICE_ACCOUNT;
        console.log("Firebase Admin Initialized securely via Environment Variables.");
    } else if (process.env.NODE_ENV !== 'production' && fs.existsSync(localServiceAccountPath)) {
        serviceAccount = require(localServiceAccountPath);
        console.warn("Firebase Admin Initialized from local serviceAccountKey.json for development.");
    } else {
        throw new Error("CRITICAL: FIREBASE_SERVICE_ACCOUNT environment variable is missing.");
    }

    if (!getApps().length) {
        initializeApp({
            credential: cert(serviceAccount)
        });
    }
} catch (error) {
    console.error("Firebase Admin Initialization Error. Server shutting down for security.", error);
    process.exit(1);
}

const aiController = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Middleware
const configuredOrigins = (process.env.CORS_ORIGINS || process.env.APP_URL || '')
    .split(',')
    .map(origin => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
const allowedOrigins = new Set([
    // Canonical production site plus Firebase Hosting's project domains.
    'https://www.examfobiya.com',
    'https://examfobiya.com',
    'https://examfobiya-ae233.web.app',
    'https://examfobiya-ae233.firebaseapp.com',
    ...configuredOrigins
]);

// Helper to identify private LAN or localhost origins (for local multi-device testing)
const isLocalOrPrivateNetworkOrigin = (urlStr) => {
    try {
        const { hostname } = new URL(urlStr);
        return (
            hostname === 'localhost' ||
            hostname === '127.0.0.1' ||
            hostname === '::1' ||
            hostname.endsWith('.local') ||
            /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
            /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
            /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
        );
    } catch {
        return false;
    }
};

if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:3000');
    allowedOrigins.add('http://127.0.0.1:3000');
    allowedOrigins.add('http://localhost:4173');
    allowedOrigins.add('http://127.0.0.1:4173');
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'display-capture=()');
    next();
});
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || isLocalOrPrivateNetworkOrigin(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    methods: ['GET', 'POST'],
    allowedHeaders: ['Authorization', 'Content-Type']
}));
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false
}));

const sensitiveActionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' }
});

// Authentication middleware for admin routes
// Verifies Firebase ID token and checks admin role in Firestore
const verifyUserToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No authentication token provided.' });
    }

    const idToken = authHeader.split('Bearer ')[1];
    try {
        const decodedToken = await getAuth().verifyIdToken(idToken);
        req.authUser = decodedToken;
        next();
    } catch (error) {
        console.error('Authentication verification failed:', error.message);
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
    }
};

const verifyAdminToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No authentication token provided.' });
    }

    const idToken = authHeader.split('Bearer ')[1];
    try {
        const decodedToken = await getAuth().verifyIdToken(idToken);
        const userDoc = await getFirestore().collection('users').doc(decodedToken.uid).get();

        if (!userDoc.exists || userDoc.data().role !== 'admin') {
            return res.status(403).json({ error: 'Forbidden: Admin access required.' });
        }

        req.adminUser = { uid: decodedToken.uid, email: decodedToken.email, role: 'admin' };
        next();
    } catch (error) {
        console.error('Admin auth verification failed:', error.message);
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
    }
};


const findUserByEmail = async (email) => {
    const rawEmail = email.trim();
    const normalizedEmail = rawEmail.toLowerCase();

    try {
        const authUser = await getAuth().getUserByEmail(normalizedEmail);

        return { exists: true, source: 'auth', authUser };
    } catch (error) {
        if (error.code !== 'auth/user-not-found') {
            throw error;
        }
    }

    let usersSnapshot = await getFirestore()
        .collection('users')
        .where('email', '==', normalizedEmail)
        .limit(1)
        .get();

    if (usersSnapshot.empty && rawEmail !== normalizedEmail) {
        usersSnapshot = await getFirestore()
            .collection('users')
            .where('email', '==', rawEmail)
            .limit(1)
            .get();
    }

    if (!usersSnapshot.empty) {
        return { exists: true, source: 'firestore', userDoc: usersSnapshot.docs[0] };
    }

    return { exists: false, source: null };
};

const getUserProfileFromAccountStatus = async (accountStatus) => {
    if (!accountStatus?.exists) {
        return null;
    }

    if (accountStatus.source === 'firestore' && accountStatus.userDoc) {
        return accountStatus.userDoc;
    }

    if (accountStatus.authUser?.uid) {
        const userDoc = await getFirestore().collection('users').doc(accountStatus.authUser.uid).get();

        if (userDoc.exists) {
            return userDoc;
        }
    }

    return null;
};

const isRecentDate = (dateValue) => {
    if (!dateValue) {
        return false;
    }

    const parsedDate = dateValue?.toDate ? dateValue.toDate() : new Date(dateValue);

    if (Number.isNaN(parsedDate.getTime())) {
        return false;
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return parsedDate > sevenDaysAgo;
};



// Routes
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

app.post('/send-otp', sensitiveActionLimiter, async (req, res) => {
    const normalizedEmail = req.body?.email?.trim().toLowerCase();
    const purpose = req.body?.purpose || 'generic';

    if (!normalizedEmail) {
        return res.status(400).json({ error: 'Email is required' });
    }

    try {
        const accountStatus = await findUserByEmail(normalizedEmail);

        if ((purpose === 'register' && accountStatus.exists) || (purpose === 'reset-password' && !accountStatus.exists)) {
            return res.status(200).json({ message: 'If the request is valid, a verification code will be sent shortly.' });
        }

        console.log("Attempting to send email via Brevo API...");

        const otpDocRef = getFirestore().collection('otps').doc(normalizedEmail);
        const existingOtp = await otpDocRef.get();
        if (existingOtp.exists && Date.now() - (existingOtp.data().requestedAt || 0) < 60 * 1000) {
            return res.status(429).json({ error: 'Please wait before requesting another verification code.' });
        }

        // Generate a cryptographically secure 6 digit OTP.
        const otp = crypto.randomInt(100000, 1000000).toString();

        // Save OTP to Firestore (expires in 10 minutes)
        await otpDocRef.set({
            code: otp,
            expiresAt: Date.now() + 10 * 60 * 1000,
            requestedAt: Date.now(),
            attempts: 0
        });

        // Context: Using Brevo API v3 over HTTPs to avoid SMTP port/auth issues
        const apiKey = process.env.EMAIL_PASS; // We will use the API Key here
        const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL_USER;

        const data = JSON.stringify({
            sender: { email: senderEmail, name: 'ExamFobiya' },
            to: [{ email: normalizedEmail }],
            subject: 'Your ExamFobiya Verification Code',
            textContent:
                `ExamFobiya Verification Code

Hello,

We received a request to verify your email address for your ExamFobiya account.

Your verification code is: ${otp}

This code will expire in 10 minutes. For your security, please do not share this code with anyone.

If you did not request this code, you can safely ignore this email.

This is an automated system-generated email. Please do not reply directly to this email.
For any queries, please email examfobiya@gmail.com.

Regards,
ExamFobiya Team`,
            htmlContent: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ExamFobiya Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7fb;font-family:Arial,sans-serif;color:#1f2937;">
    <div style="max-width:600px;margin:0 auto;padding:32px 16px;">
        <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.08);">
            <div style="background:linear-gradient(135deg,#0f172a,#1d4ed8);padding:28px 32px;color:#ffffff;">
                <p style="margin:0;font-size:14px;letter-spacing:0.08em;text-transform:uppercase;color:#ffd700;">ExamFobiya</p>
                <h1 style="margin:10px 0 0;font-size:28px;line-height:1.2;font-weight:700;">Your verification code</h1>
            </div>
            <div style="padding:32px;">
                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Hello,</p>
                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                    We received a request to verify your email address for your ExamFobiya account.
                </p>
                <div style="margin:24px 0;padding:20px;border:1px dashed #93c5fd;border-radius:12px;background:#eff6ff;text-align:center;">
                    <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#2563eb;">Verification Code</p>
                    <p style="margin:0;font-size:36px;line-height:1;font-weight:700;letter-spacing:0.3em;color:#0f172a;">${otp}</p>
                </div>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">
                    This code will expire in <strong>10 minutes</strong>. For your security, please do not share it with anyone.
                </p>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#4b5563;">
                    If you did not request this code, you can safely ignore this email.
                </p>
                <div style="padding-top:20px;border-top:1px solid #e5e7eb;">
                    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#6b7280;">
                        Regards,<br />
                        <strong style="color:#111827;">ExamFobiya Team</strong>
                    </p>
                    <p style="margin:0 0 4px;font-size:12px;line-height:1.5;color:#9ca3af;">
                        This is an automated system-generated email. Please do not reply directly to this email.
                    </p>
                    <p style="margin:0;font-size:12px;line-height:1.5;color:#9ca3af;">
                        For any queries, please email <a href="mailto:examfobiya@gmail.com" style="color:#2563eb;text-decoration:underline;">examfobiya@gmail.com</a>.
                    </p>
                </div>
            </div>
        </div>
    </div>
</body>
</html>`
        });

        const options = {
            hostname: 'api.brevo.com',
            port: 443,
            path: '/v3/smtp/email',
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        const https = require('https');
        const apiReq = https.request(options, (apiRes) => {
            let responseData = '';

            apiRes.on('data', (chunk) => {
                responseData += chunk;
            });

            apiRes.on('end', () => {
                if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                    console.log(`Email sent to ${normalizedEmail}`);
                    res.status(200).json({ message: 'OTP sent successfully' });
                } else {
                    console.error('Brevo API Error:', responseData);
                    res.status(500).json({ error: 'Failed to send OTP via API: ' + responseData });
                }
            });
        });

        apiReq.on('error', (error) => {
            console.error('Network Error:', error);
            res.status(500).json({ error: 'Failed to verify OTP: ' + error.message });
        });

        apiReq.write(data);
        apiReq.end();

    } catch (error) {
        console.error('Server Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Check Admin Role Endpoint
app.post('/api/check-admin', verifyUserToken, sensitiveActionLimiter, async (req, res) => {
    const email = req.authUser.email;
    if (!email) return res.status(400).json({ error: 'Email required' });

    try {
        const accountStatus = await findUserByEmail(email);
        const userProfileDoc = await getUserProfileFromAccountStatus(accountStatus);

        if (!accountStatus.exists || !userProfileDoc) {
            return res.status(404).json({ error: 'Account not found.' });
        }

        const userData = userProfileDoc.data();
        if (userData.role !== 'admin') {
            return res.status(403).json({ error: 'You are not an Admin! Please reset your password in the User portal.' });
        }

        res.status(200).json({ message: 'User is admin' });
    } catch (error) {
        console.error('Error checking admin role:', error);
        res.status(500).json({ error: 'Failed to verify account permissions.' });
    }
});

app.post('/api/check-account-exists', verifyUserToken, sensitiveActionLimiter, async (req, res) => {
    const normalizedEmail = req.authUser.email?.trim().toLowerCase();

    if (!normalizedEmail) {
        return res.status(400).json({ error: 'Email is required' });
    }

    try {
        const accountStatus = await findUserByEmail(normalizedEmail);

        return res.status(200).json({ exists: accountStatus.exists });
    } catch (error) {
        console.error('Error checking account existence:', error);
        return res.status(500).json({ error: 'Failed to verify account.' });
    }
});

// OTP Verification Endpoint (For Registration Flow)
app.post('/api/verify-otp', sensitiveActionLimiter, async (req, res) => {
    const normalizedEmail = req.body?.email?.trim().toLowerCase();
    const { otp } = req.body;

    if (!normalizedEmail || !otp) {
        return res.status(400).json({ error: 'Email and OTP are required' });
    }

    try {
        const otpDocRef = getFirestore().collection('otps').doc(normalizedEmail);
        const otpDoc = await otpDocRef.get();
        if (!otpDoc.exists) {
            return res.status(400).json({ error: 'No OTP found for this email. Please request a new one.' });
        }

        const otpData = otpDoc.data();
        if ((otpData.attempts || 0) >= 5) {
            await otpDocRef.delete();
            return res.status(400).json({ error: 'Verification code is invalid or expired.' });
        }
        if (otpData.code !== otp) {
            await otpDocRef.update({ attempts: (otpData.attempts || 0) + 1 });
            return res.status(400).json({ error: 'Invalid OTP code.' });
        }

        if (Date.now() > otpData.expiresAt) {
            await otpDocRef.delete();
            return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
        }

        // OTP is valid! Delete it so it cannot be reused.
        await otpDocRef.delete();

        res.status(200).json({ message: 'OTP Verified successfully' });
    } catch (error) {
        console.error("Error verifying OTP:", error);
        res.status(500).json({ error: 'Failed to verify OTP internally.' });
    }
});

// Password Reset Endpoint
app.post('/api/reset-password', sensitiveActionLimiter, async (req, res) => {
    const normalizedEmail = req.body?.email?.trim().toLowerCase();
    const { otp, newPassword } = req.body;

    if (!normalizedEmail || !otp || !newPassword) {
        return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 1024) {
        return res.status(400).json({ error: 'Password must be between 6 and 1024 characters.' });
    }

    try {
        // Validate OTP security
        const otpDocRef = getFirestore().collection('otps').doc(normalizedEmail);
        const otpDoc = await otpDocRef.get();
        if (!otpDoc.exists) {
            return res.status(400).json({ error: 'No OTP found for this email. Please request a new one.' });
        }

        const otpData = otpDoc.data();
        if ((otpData.attempts || 0) >= 5) {
            await otpDocRef.delete();
            return res.status(400).json({ error: 'Verification code is invalid or expired.' });
        }
        if (otpData.code !== otp) {
            await otpDocRef.update({ attempts: (otpData.attempts || 0) + 1 });
            return res.status(400).json({ error: 'Invalid OTP code.' });
        }

        if (Date.now() > otpData.expiresAt) {
            await otpDocRef.delete();
            return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
        }

        // Fetch user using email
        const userRecord = await getAuth().getUserByEmail(normalizedEmail);

        // Update user's password
        await getAuth().updateUser(userRecord.uid, {
            password: newPassword
        });


        // Delete valid OTP to prevent reuse
        await otpDocRef.delete();

        res.status(200).json({ message: 'Password successfully reset' });
    } catch (error) {
        console.error('Password reset error:', error);
        res.status(500).json({ error: error.message });
    }
});

const ADMIN_ANALYTICS_CACHE_TTL_MS = 60 * 1000;
let adminAnalyticsCache = {
    data: null,
    expiresAt: 0
};
let inFlightAdminAnalyticsPromise = null;

const computeAdminAnalytics = async () => {
    const database = getFirestore();
    const [booksSnapshot, questionPdfsSnapshot, solvedPyqsSnapshot] = await Promise.all([
        database.collection('books')
            .select('createdAt', 'genre', 'category', 'programmingSolutions', 'hasProgrammingSolution')
            .get(),
        database.collectionGroup('questionPdfs')
            .select('course')
            .get(),
        database.collection('courses').doc('solved_pyqs').collection('items')
            .select('course')
            .get()
    ]);

    const genreCounts = {};
    let newBooksCount = 0;
    let totalProgrammingSolutions = 0;
    const programmingByGenre = {};

    booksSnapshot.forEach((bookDoc) => {
        const data = bookDoc.data();

        if (isRecentDate(data.createdAt)) {
            newBooksCount += 1;
        }

        const genre = data.genre || data.category || 'Uncategorized';
        genreCounts[genre] = (genreCounts[genre] || 0) + 1;

        // Count programming solutions
        const solCount = Array.isArray(data.programmingSolutions)
            ? data.programmingSolutions.length
            : (data.hasProgrammingSolution ? 1 : 0);
        totalProgrammingSolutions += solCount;
        if (solCount > 0) {
            programmingByGenre[genre] = (programmingByGenre[genre] || 0) + solCount;
        }
    });

    // Count questions by course
    const questionsByCourse = {};
    questionPdfsSnapshot.forEach((qDoc) => {
        const data = qDoc.data();
        const course = data.course || 'Other';
        questionsByCourse[course] = (questionsByCourse[course] || 0) + 1;
    });

    // Count solved PYQs by course
    const solvedPyqsByCourse = {};
    solvedPyqsSnapshot.forEach((pyqDoc) => {
        const data = pyqDoc.data();
        const course = (data.course || '').trim() || 'Other';
        solvedPyqsByCourse[course] = (solvedPyqsByCourse[course] || 0) + 1;
    });

    return {
        totalBooks: booksSnapshot.size,
        newBooksCount,
        genreData: Object.entries(genreCounts).map(([name, value]) => ({ name, value })),
        totalQuestions: questionPdfsSnapshot.size,
        questionsData: Object.entries(questionsByCourse).map(([name, value]) => ({ name, value })),
        totalProgrammingSolutions,
        programmingData: Object.entries(programmingByGenre).map(([name, value]) => ({ name, value })),
        totalSolvedPyqs: solvedPyqsSnapshot.size,
        solvedPyqsData: Object.entries(solvedPyqsByCourse).map(([name, value]) => ({ name, value }))
    };
};

app.get('/api/admin/analytics', verifyAdminToken, async (req, res) => {
    try {
        const forceRefresh = req.query.refresh === '1';
        const now = Date.now();

        if (!forceRefresh && adminAnalyticsCache.data && now < adminAnalyticsCache.expiresAt) {
            return res.status(200).json(adminAnalyticsCache.data);
        }

        if (!inFlightAdminAnalyticsPromise || forceRefresh) {
            inFlightAdminAnalyticsPromise = computeAdminAnalytics()
                .then((analyticsPayload) => {
                    adminAnalyticsCache = {
                        data: analyticsPayload,
                        expiresAt: Date.now() + ADMIN_ANALYTICS_CACHE_TTL_MS
                    };
                    return analyticsPayload;
                })
                .finally(() => {
                    inFlightAdminAnalyticsPromise = null;
                });
        }

        const payload = await inFlightAdminAnalyticsPromise;
        res.status(200).json(payload);
    } catch (error) {
        console.error('Error fetching admin analytics:', error);
        res.status(500).json({ error: 'Failed to fetch analytics data.' });
    }
});



// --- Automated API Keep-Alive Service ---
const TWENTY_FIVE_DAYS_MS = 25 * 24 * 60 * 60 * 1000;

const sendBrevoKeepAlivePing = async () => {
    const apiKey = process.env.EMAIL_PASS;
    const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL_USER;

    if (!apiKey) {
        console.warn('[Keep-Alive] Skipping Brevo ping: EMAIL_PASS environment variable not set.');
        return { success: false, reason: 'EMAIL_PASS missing in environment' };
    }

    const data = JSON.stringify({
        sender: { email: senderEmail, name: 'ExamFobiya System' },
        to: [{ email: senderEmail }],
        subject: 'ExamFobiya API Keep-Alive Heartbeat',
        textContent: `Automated Keep-Alive Ping triggered at ${new Date().toISOString()} to prevent Brevo API key inactivity deactivation.`
    });

    const options = {
        hostname: 'api.brevo.com',
        port: 443,
        path: '/v3/smtp/email',
        method: 'POST',
        headers: {
            'api-key': apiKey,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data)
        }
    };

    return new Promise((resolve) => {
        const https = require('https');
        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    console.log('[Keep-Alive] Brevo API ping successful.');
                    resolve({ success: true, statusCode: res.statusCode });
                } else {
                    let errMsg = body;
                    try {
                        const parsed = JSON.parse(body);
                        errMsg = parsed.message || body;
                    } catch (e) { }
                    console.error('[Keep-Alive] Brevo API ping error:', errMsg);
                    resolve({ success: false, statusCode: res.statusCode, error: errMsg });
                }
            });
        });
        req.on('error', (err) => {
            console.error('[Keep-Alive] Brevo API network error:', err.message);
            resolve({ success: false, error: err.message });
        });
        req.write(data);
        req.end();
    });
};

const sendGeminiKeepAlivePing = async () => {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
        console.warn('[Keep-Alive] Skipping Gemini ping: GEMINI_API_KEY environment variable not set.');
        return { success: false, reason: 'GEMINI_API_KEY missing in environment' };
    }

    try {
        const { generateContentWithFallback } = require('./utils/geminiClient');
        const { modelName } = await generateContentWithFallback("Keep alive check");
        console.log(`[Keep-Alive] Gemini API ping successful (model: ${modelName}).`);
        return { success: true, model: modelName };
    } catch (err) {
        const { getGeminiErrorStatus } = require('./utils/geminiClient');
        const statusCode = getGeminiErrorStatus(err);
        console.error('[Keep-Alive] Gemini API ping error:', err.message);
        return { success: false, statusCode, error: err.message };
    }
};


const maskApiKey = (keyStr) => {
    if (!keyStr) return 'Not Configured';
    if (keyStr.length <= 8) return keyStr.substring(0, 2) + '...' + keyStr.substring(keyStr.length - 2);
    return keyStr.substring(0, 4) + '...' + keyStr.substring(keyStr.length - 4);
};

const checkAndRunKeepAlivePings = async (force = false, target = 'all') => {
    try {
        const db = getFirestore();
        const docRef = db.collection('system_status').doc('api_keepalive');
        const docSnap = await docRef.get();
        const now = Date.now();
        const existingData = docSnap.exists ? docSnap.data() : {};

        if (!force && docSnap.exists) {
            const lastPingAt = docSnap.data().lastPingAt || 0;
            if (now - lastPingAt < TWENTY_FIVE_DAYS_MS) {
                const daysRemaining = Math.round((TWENTY_FIVE_DAYS_MS - (now - lastPingAt)) / (24 * 60 * 60 * 1000));
                console.log(`[Keep-Alive] Next scheduled API ping in ~${daysRemaining} days.`);
                return { skipped: true, daysRemaining };
            }
        }

        console.log(`[Keep-Alive] Executing API keep-alive pings (target: ${target})...`);
        let brevoResult = existingData.brevoStatus || null;
        let geminiResult = existingData.geminiStatus || null;

        if (target === 'all' || target === 'brevo') {
            brevoResult = await sendBrevoKeepAlivePing();
        }
        if (target === 'all' || target === 'gemini') {
            geminiResult = await sendGeminiKeepAlivePing();
        }

        const statusRecord = {
            lastPingAt: now,
            lastPingFormatted: new Date(now).toLocaleString('en-US'),
            brevoStatus: brevoResult,
            geminiStatus: geminiResult,
            updatedAt: new Date().toISOString()
        };

        await docRef.set(statusRecord, { merge: true });
        console.log('[Keep-Alive] Keep-alive status recorded in Firestore.');
        return statusRecord;
    } catch (err) {
        console.error('[Keep-Alive] Error during keep-alive routine:', err);
        return { error: err.message };
    }
};

// GET API Keys Status Route
app.get('/api/admin/api-keys-status', verifyAdminToken, async (req, res) => {
    try {
        const db = getFirestore();
        const docRef = db.collection('system_status').doc('api_keepalive');
        const docSnap = await docRef.get();
        const data = docSnap.exists ? docSnap.data() : {};

        const brevoKey = process.env.EMAIL_PASS;
        const geminiKey = process.env.GEMINI_API_KEY;

        const brevoStatus = data.brevoStatus || null;
        const geminiStatus = data.geminiStatus || null;

        const keys = [
            {
                id: 'brevo',
                name: 'Brevo Email Infrastructure API',
                envVar: 'EMAIL_PASS',
                configured: !!brevoKey,
                maskedKey: maskApiKey(brevoKey),
                status: !brevoKey ? 'unconfigured' : (brevoStatus?.success ? 'active' : (brevoStatus ? 'error' : 'untested')),
                lastChecked: data.lastPingFormatted || (data.lastPingAt ? new Date(data.lastPingAt).toLocaleString('en-US') : 'Never'),
                lastError: brevoStatus?.error || brevoStatus?.reason || null
            },
            {
                id: 'gemini',
                name: 'Google Gemini AI API',
                envVar: 'GEMINI_API_KEY',
                configured: !!geminiKey,
                maskedKey: maskApiKey(geminiKey),
                status: !geminiKey ? 'unconfigured' : (geminiStatus?.success ? 'active' : (geminiStatus ? 'error' : 'untested')),
                lastChecked: data.lastPingFormatted || (data.lastPingAt ? new Date(data.lastPingAt).toLocaleString('en-US') : 'Never'),
                lastError: geminiStatus?.error || geminiStatus?.reason || null
            }
        ];

        res.status(200).json({
            lastPingAt: data.lastPingAt || null,
            lastPingFormatted: data.lastPingFormatted || 'Never',
            keys
        });
    } catch (err) {
        console.error('Error getting API keys status:', err);
        res.status(500).json({ error: 'Failed to retrieve API key statuses.' });
    }
});

// AI Question Parsing Route
app.post('/api/ai/parse-questions', verifyAdminToken, sensitiveActionLimiter, aiController.parseQuestions);

// Programming solution duplicate check (admin-only because solution content is submitted here)
app.post('/api/ai/check-similar-programming-solutions', verifyAdminToken, aiController.checkSimilarProgrammingSolutions);

// Manual Keep-Alive Ping Trigger Route
app.post('/api/admin/keepalive-ping', verifyAdminToken, async (req, res) => {

    try {
        const { target = 'all' } = req.body || {};
        const result = await checkAndRunKeepAlivePings(true, target);
        res.status(200).json({ message: 'Keep-alive ping process completed', result });
    } catch (err) {
        res.status(500).json({ error: 'Failed to run keep-alive ping', message: err.message });
    }
});
// Admin Maintenance Mode Management Routes
app.post('/api/admin/maintenance-mode', verifyAdminToken, async (req, res) => {
    const { enabled } = req.body || {};
    try {
        await getFirestore().collection('stats').doc('system_settings').set({
            maintenanceMode: !!enabled,
            updatedAt: new Date().toISOString()
        }, { merge: true });
        res.status(200).json({ message: `Maintenance mode updated to ${!!enabled}`, maintenanceMode: !!enabled });
    } catch (err) {
        console.error('Failed to update maintenance mode:', err);
        res.status(500).json({ error: 'Failed to update maintenance mode: ' + err.message });
    }
});

app.get('/api/maintenance-mode', async (req, res) => {
    try {
        const docSnap = await getFirestore().collection('stats').doc('system_settings').get();
        const maintenanceMode = docSnap.exists ? (docSnap.data().maintenanceMode || false) : false;
        res.status(200).json({ maintenanceMode });
    } catch (err) {
        res.status(500).json({ maintenanceMode: false, error: err.message });
    }
});

// Admin Delete User Account Route
app.post('/api/admin/delete-user', verifyAdminToken, async (req, res) => {
    const { userId } = req.body || {};

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
    }

    if (userId === req.adminUser.uid) {
        return res.status(400).json({ error: 'You cannot delete your own admin account.' });
    }

    try {
        // Delete user document from Firestore 'users' collection
        await getFirestore().collection('users').doc(userId).delete();

        // Delete user from Firebase Auth
        try {
            await getAuth().deleteUser(userId);
        } catch (authErr) {
            console.warn(`Auth user ${userId} delete warning:`, authErr.message);
        }

        res.status(200).json({ message: 'User account deleted successfully' });
    } catch (err) {
        console.error(`Failed to delete user ${userId}:`, err);
        res.status(500).json({ error: 'Failed to delete user account: ' + err.message });
    }
});

const handleSendPasswordReset = async (req, res) => {
    const { email } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
        return res.status(400).json({ error: 'Email is required' });
    }

    try {
        const reqOrigin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : null);
        const appOrigin = (process.env.APP_URL || reqOrigin || 'http://localhost:5173').replace(/\/$/, '');

        const actionCodeSettings = {
            url: `${appOrigin}/reset-password`,
            handleCodeInApp: true
        };

        let firebaseResetLink = '';
        try {
            firebaseResetLink = await getAuth().generatePasswordResetLink(normalizedEmail, actionCodeSettings);
        } catch (authErr) {
            console.warn('Firebase Auth error generating reset link with actionCodeSettings, trying default:', authErr.message);
            try {
                firebaseResetLink = await getAuth().generatePasswordResetLink(normalizedEmail);
            } catch (fallbackAuthErr) {
                console.error('Firebase Auth error generating reset link:', fallbackAuthErr.message);
                if (fallbackAuthErr.code === 'auth/user-not-found') {
                    return res.status(404).json({ error: `No registered Auth account found for email "${normalizedEmail}".` });
                }
                return res.status(400).json({ error: `Firebase Auth error: ${fallbackAuthErr.message}` });
            }
        }

        let oobCode = '';
        try {
            const parsedUrl = new URL(firebaseResetLink);
            oobCode = parsedUrl.searchParams.get('oobCode') || '';
        } catch (e) {
            console.error('Error parsing firebaseResetLink URL:', e);
        }

        // Construct custom web app URL pointing to /reset-password page
        const finalResetLink = oobCode
            ? `${appOrigin}/reset-password?oobCode=${encodeURIComponent(oobCode)}&email=${encodeURIComponent(normalizedEmail)}`
            : firebaseResetLink;

        const apiKey = process.env.EMAIL_PASS;
        const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL_USER || 'examfobiya@gmail.com';

        if (!apiKey) {
            console.warn('EMAIL_PASS API key missing in environment');
            return res.status(500).json({ error: 'Brevo EMAIL_PASS API key is not configured on the server.' });
        }

        const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <title>Reset Your Password - ExamFobiya</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 40px 16px;">
        <tr>
            <td align="center">
                <!-- Main Email Container Card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08);">
                    
                    <!-- Top Brand Header Banner -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%); padding: 36px 40px; text-align: left;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td>
                                        <div style="display: inline-block; padding: 6px 14px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 9999px; margin-bottom: 14px;">
                                            <span style="color: #60a5fa; font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;">EXAMFOBIYA SECURITY</span>
                                        </div>
                                        <h1 style="margin: 0 0 6px; font-size: 26px; line-height: 1.25; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">Password Reset</h1>
                                        <p style="margin: 0; font-size: 14px; color: #94a3b8;">Official account security notification</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px 40px 32px;">
                            
                            <!-- Admin Notice Callout Badge -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 28px;">
                                <tr>
                                    <td style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 14px; padding: 16px 20px;">
                                        <p style="margin: 0 0 4px; font-size: 12px; font-weight: 800; color: #1e40af; text-transform: uppercase; letter-spacing: 0.06em;">Admin Initiated Reset</p>
                                        <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #1e3a8a;">
                                            This password reset was generated by an administrator for: <strong style="color: #0f172a; word-break: break-all;">${normalizedEmail}</strong>
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #334155; font-weight: 500;">Hello,</p>
                            <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #475569;">
                                An administrator has requested a password reset for your ExamFobiya account. Please click the button below to set up a new password for your account:
                            </p>

                            <!-- Primary CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 32px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${finalResetLink}" target="_blank" style="display: inline-block; padding: 16px 36px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(37, 99, 235, 0.4); letter-spacing: 0.02em; transition: all 0.2s ease;">
                                            Reset Password
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Fallback Link Section -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 32px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #334155;">If the button above does not work:</p>
                                        <p style="margin: 0 0 8px; font-size: 13px; color: #64748b; line-height: 1.5;">Copy and paste the following link directly into your browser navigation bar:</p>
                                        <div style="background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; word-break: break-all;">
                                            <a href="${finalResetLink}" target="_blank" style="color: #2563eb; font-size: 13px; font-family: monospace, monospace; text-decoration: none;">${finalResetLink}</a>
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <!-- Security Notice -->
                            <p style="margin: 28px 0 0; font-size: 13px; line-height: 1.6; color: #94a3b8; text-align: center;">
                                For security, this link is unique to your account. If you did not expect this reset, please notify your team administrator immediately.
                            </p>

                            <!-- Footer Divider & Signature -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 24px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 4px; font-size: 14px; color: #475569; font-weight: 600;">Best regards,</p>
                                        <p style="margin: 0; font-size: 14px; color: #0f172a; font-weight: 700;">ExamFobiya Administration Team</p>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Bottom Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
                            <p style="margin: 0 0 6px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                This is an automated system-generated email. Please do not reply directly to this email.
                            </p>
                            <p style="margin: 0 0 12px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                For any queries, please email <a href="mailto:examfobiya@gmail.com" style="color: #2563eb; text-decoration: underline;">examfobiya@gmail.com</a>.
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #94a3b8;">© ${new Date().getFullYear()} ExamFobiya. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

        const data = JSON.stringify({
            sender: { email: senderEmail, name: 'ExamFobiya Admin' },
            to: [{ email: normalizedEmail }],
            subject: 'Password Reset Generated by Admin - ExamFobiya',
            textContent: `Password Reset Request (Generated by Administrator) - ExamFobiya\n\nAdmin Notice: This password reset email has been generated directly by an Administrator for your account.\n\nClick the link below to reset your password:\n${finalResetLink}\n\nIf the link does not work, copy and paste this URL into your browser:\n${finalResetLink}\n\nThis is an automated system-generated email. Please do not reply directly to this email.\nFor any queries, please email examfobiya@gmail.com.\n\nBest regards,\nExamFobiya Administration Team`,
            htmlContent
        });

        const options = {
            hostname: 'api.brevo.com',
            port: 443,
            path: '/v3/smtp/email',
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };

        const https = require('https');
        const apiReq = https.request(options, (apiRes) => {
            let responseData = '';
            apiRes.on('data', (chunk) => { responseData += chunk; });
            apiRes.on('end', () => {
                if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                    console.log(`Password reset email sent to ${normalizedEmail}`);
                    res.status(200).json({ message: `Password reset email sent successfully to ${normalizedEmail}` });
                } else {
                    console.error('Brevo API Error:', responseData);
                    res.status(500).json({ error: 'Failed to send reset email: ' + responseData });
                }
            });
        });

        apiReq.on('error', (error) => {
            console.error('Network Error:', error);
            res.status(500).json({ error: 'Failed to send reset email: ' + error.message });
        });

        apiReq.write(data);
        apiReq.end();

    } catch (error) {
        console.error('Error generating/sending password reset link:', error);
        res.status(500).json({ error: error.message || 'Failed to send password reset email.' });
    }
};

app.post('/api/auth/send-password-reset', verifyAdminToken, sensitiveActionLimiter, handleSendPasswordReset);
app.post('/api/admin/send-password-reset', verifyAdminToken, sensitiveActionLimiter, handleSendPasswordReset);

// ── Welcome Email Endpoint (with Deduplication Guard) ─────────────────────────
const recentWelcomeEmailLocks = new Map();

app.post('/api/send-welcome-email', verifyUserToken, sensitiveActionLimiter, async (req, res) => {
    const { email, username } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
        return res.status(400).json({ error: 'Email is required' });
    }

    if (req.authUser.email?.toLowerCase() !== normalizedEmail) {
        return res.status(403).json({ error: 'You may only request a welcome email for your own account.' });
    }

    const cleanUsername = (username || normalizedEmail.split('@')[0]).trim();

    try {
        // 1. In-memory rapid deduplication lock (blocks concurrent requests within 5 minutes)
        const lastSentTimestamp = recentWelcomeEmailLocks.get(normalizedEmail);
        const now = Date.now();
        if (lastSentTimestamp && (now - lastSentTimestamp) < 5 * 60 * 1000) {
            console.log(`[Welcome Email] In-memory lock prevented duplicate welcome email for: ${normalizedEmail}`);
            return res.status(200).json({ message: 'Welcome email already processed recently.' });
        }

        // 2. Firestore persistent idempotency check
        const welcomeDocRef = getFirestore().collection('welcome_emails').doc(normalizedEmail);
        const welcomeDoc = await welcomeDocRef.get();
        if (welcomeDoc.exists) {
            console.log(`[Welcome Email] Persistent record found. Skipping duplicate welcome email for: ${normalizedEmail}`);
            recentWelcomeEmailLocks.set(normalizedEmail, now);
            return res.status(200).json({ message: 'Welcome email has already been sent to this account.' });
        }

        // Mark in-memory lock immediately
        recentWelcomeEmailLocks.set(normalizedEmail, now);

        const reqOrigin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : null);
        const appOrigin = (process.env.APP_URL || reqOrigin || 'http://localhost:5173').replace(/\/$/, '');

        const apiKey = process.env.EMAIL_PASS;
        const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL_USER || 'examfobiya@gmail.com';

        if (!apiKey) {
            console.warn('EMAIL_PASS API key missing in environment for welcome email');
            return res.status(500).json({ error: 'Brevo EMAIL_PASS API key is not configured on the server.' });
        }

        const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <title>Welcome to ExamFobiya</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 40px 16px;">
        <tr>
            <td align="center">
                <!-- Main Email Container Card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08);">
                    
                    <!-- Top Brand Header Banner -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%); padding: 36px 40px; text-align: left;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td>
                                        <div style="display: inline-block; padding: 6px 14px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 9999px; margin-bottom: 14px;">
                                            <span style="color: #60a5fa; font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;">WELCOME TO EXAMFOBIYA</span>
                                        </div>
                                        <h1 style="margin: 0 0 6px; font-size: 26px; line-height: 1.25; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">Welcome to the Platform</h1>
                                        <p style="margin: 0; font-size: 14px; color: #94a3b8;">Your account is ready to explore academic resources</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px 40px 32px;">
                            
                            <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #334155; font-weight: 600;">Hello ${cleanUsername},</p>
                            <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: #475569;">
                                Thank you for joining ExamFobiya! Your account has been successfully created. We are excited to support your exam preparation and academic journey with curated resources.
                            </p>

                            <!-- Features Overview -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 28px;">
                                <tr>
                                    <td style="padding: 12px 0;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 10px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #0f172a;">Academic Textbooks & Notes</p>
                                                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.4;">Access curated books, reference guides, and subject materials.</p>
                                                </td>
                                            </tr>
                                        </table>
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 10px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #0f172a;">Previous Year Question Papers</p>
                                                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.4;">Download semester question papers organized by course and subject.</p>
                                                </td>
                                            </tr>
                                        </table>
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 10px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #0f172a;">Programming Solutions</p>
                                                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.4;">Explore verified code solutions and implementations in multiple languages.</p>
                                                </td>
                                            </tr>
                                        </table>
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #0f172a;">Personalized Experience & Themes</p>
                                                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.4;">Save favorites and switch between multiple sleek themes in Settings.</p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Primary CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${appOrigin}/" target="_blank" style="display: inline-block; padding: 16px 36px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(37, 99, 235, 0.4); letter-spacing: 0.02em;">
                                            Explore ExamFobiya
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Footer Divider & Signature -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 24px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 4px; font-size: 14px; color: #475569; font-weight: 600;">Best regards,</p>
                                        <p style="margin: 0; font-size: 14px; color: #0f172a; font-weight: 700;">ExamFobiya Team</p>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Bottom Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
                            <p style="margin: 0 0 6px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                This is an automated system-generated email. Please do not reply directly to this email.
                            </p>
                            <p style="margin: 0 0 12px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                For any queries, please email <a href="mailto:examfobiya@gmail.com" style="color: #2563eb; text-decoration: underline;">examfobiya@gmail.com</a>.
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #94a3b8;">&copy; ${new Date().getFullYear()} ExamFobiya. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

        const data = JSON.stringify({
            sender: { email: senderEmail, name: 'ExamFobiya' },
            to: [{ email: normalizedEmail }],
            subject: 'Welcome to ExamFobiya - Start Exploring Study Materials',
            textContent: `Welcome to ExamFobiya\n\nHello ${cleanUsername},\n\nThank you for joining ExamFobiya! Your account has been created successfully.\n\nYou now have access to:\n- Academic Textbooks & Reference Materials\n- Previous Year Question Papers\n- Programming Solutions & Code Implementations\n- Personalized Library & Theme Customization\n\nStart exploring now: ${appOrigin}/\n\nThis is an automated system-generated email. Please do not reply directly to this email.\nFor any queries, please email examfobiya@gmail.com.\n\nBest regards,\nExamFobiya Team`,
            htmlContent
        });

        const options = {
            hostname: 'api.brevo.com',
            port: 443,
            path: '/v3/smtp/email',
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };

        const https = require('https');
        const apiReq = https.request(options, (apiRes) => {
            let responseData = '';
            apiRes.on('data', (chunk) => { responseData += chunk; });
            apiRes.on('end', async () => {
                if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                    console.log(`Welcome email sent to ${normalizedEmail}`);
                    try {
                        await welcomeDocRef.set({
                            email: normalizedEmail,
                            username: cleanUsername,
                            sentAt: Date.now(),
                            sentAtFormatted: new Date().toISOString()
                        });
                    } catch (storeErr) {
                        console.warn('Failed to record welcome email in Firestore:', storeErr.message);
                    }
                    res.status(200).json({ message: `Welcome email sent successfully to ${normalizedEmail}` });
                } else {
                    console.error('Brevo API Error (Welcome Email):', responseData);
                    recentWelcomeEmailLocks.delete(normalizedEmail);
                    res.status(500).json({ error: 'Failed to send welcome email: ' + responseData });
                }
            });
        });

        apiReq.on('error', (error) => {
            console.error('Network Error (Welcome Email):', error);
            recentWelcomeEmailLocks.delete(normalizedEmail);
            res.status(500).json({ error: 'Failed to send welcome email: ' + error.message });
        });

        apiReq.write(data);
        apiReq.end();

    } catch (error) {
        console.error('Error in send-welcome-email:', error);
        recentWelcomeEmailLocks.delete(normalizedEmail);
        res.status(500).json({ error: error.message || 'Failed to send welcome email.' });
    }
});

// ── Role Change Notification Endpoint ─────────────────────────────────────────
app.post('/api/admin/notify-role-change', verifyAdminToken, sensitiveActionLimiter, async (req, res) => {
    const { email, username, newRole } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
        return res.status(400).json({ error: 'Email is required' });
    }

    if (!newRole || (newRole !== 'admin' && newRole !== 'user')) {
        return res.status(400).json({ error: 'Valid newRole (admin or user) is required' });
    }

    const cleanUsername = (username || normalizedEmail.split('@')[0]).trim();
    const isPromotion = newRole === 'admin';

    try {
        const reqOrigin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : null);
        const appOrigin = (process.env.APP_URL || reqOrigin || 'http://localhost:5173').replace(/\/$/, '');

        const apiKey = process.env.EMAIL_PASS;
        const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL_USER || 'examfobiya@gmail.com';

        if (!apiKey) {
            console.warn('EMAIL_PASS API key missing in environment for role notification');
            return res.status(500).json({ error: 'Brevo EMAIL_PASS API key is not configured on the server.' });
        }

        const subject = isPromotion
            ? 'Account Notification: You have been promoted to Administrator'
            : 'Account Notification: Your account role has been updated';

        const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <title>${subject} - ExamFobiya</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 40px 16px;">
        <tr>
            <td align="center">
                <!-- Main Email Container Card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08);">
                    
                    <!-- Top Brand Header Banner -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%); padding: 36px 40px; text-align: left;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td>
                                        <div style="display: inline-block; padding: 6px 14px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 9999px; margin-bottom: 14px;">
                                            <span style="color: #60a5fa; font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;">
                                                ${isPromotion ? 'ADMINISTRATIVE PRIVILEGES' : 'ACCOUNT STATUS UPDATE'}
                                            </span>
                                        </div>
                                        <h1 style="margin: 0 0 6px; font-size: 26px; line-height: 1.25; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">
                                            ${isPromotion ? 'Promoted to Administrator' : 'Account Role Updated'}
                                        </h1>
                                        <p style="margin: 0; font-size: 14px; color: #94a3b8;">
                                            ${isPromotion ? 'Official administrative permission notification' : 'Official account permission update'}
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px 40px 32px;">
                            
                            <!-- Role Status Badge -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 28px;">
                                <tr>
                                    <td style="background-color: ${isPromotion ? '#eff6ff' : '#f8fafc'}; border: 1px solid ${isPromotion ? '#bfdbfe' : '#e2e8f0'}; border-radius: 14px; padding: 16px 20px;">
                                        <p style="margin: 0 0 4px; font-size: 12px; font-weight: 800; color: ${isPromotion ? '#1e40af' : '#475569'}; text-transform: uppercase; letter-spacing: 0.06em;">
                                            Role Status: ${isPromotion ? 'Administrator' : 'Standard User'}
                                        </p>
                                        <p style="margin: 0; font-size: 14px; line-height: 1.5; color: ${isPromotion ? '#1e3a8a' : '#334155'};">
                                            Account: <strong style="color: #0f172a; word-break: break-all;">${normalizedEmail}</strong>
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #334155; font-weight: 600;">Hello ${cleanUsername},</p>
                            
                            ${isPromotion ? `
                            <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #475569;">
                                An administrator has updated your ExamFobiya account role to <strong>Administrator</strong>. You now have elevated permissions across the platform, including access to the Admin Dashboard and management tools.
                            </p>

                            <!-- Admin Capabilities Box -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin-bottom: 28px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 10px; font-size: 13px; font-weight: 800; color: #1e293b; text-transform: uppercase; letter-spacing: 0.05em;">Administrator Capabilities</p>
                                        <ul style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.6;">
                                            <li style="margin-bottom: 6px;"><strong>Dashboard & Analytics:</strong> Access platform insights, active catalog totals, and system status.</li>
                                            <li style="margin-bottom: 6px;"><strong>Content Management:</strong> Add, edit, and organize books, question PDFs, and programming solutions.</li>
                                            <li><strong>User Administration:</strong> View registered users and manage user roles.</li>
                                        </ul>
                                    </td>
                                </tr>
                            </table>

                            <!-- Primary CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${appOrigin}/admin" target="_blank" style="display: inline-block; padding: 16px 36px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(37, 99, 235, 0.4); letter-spacing: 0.02em;">
                                            Go to Admin Dashboard
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 24px 0 0; font-size: 13px; line-height: 1.6; color: #94a3b8; text-align: center;">
                                Please ensure your account credentials remain secure. If you did not expect this administrative promotion, please inform the team immediately.
                            </p>
                            ` : `
                            <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #475569;">
                                Your ExamFobiya account role has been updated to <strong>Standard User</strong> by an administrator.
                            </p>
                            <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: #475569;">
                                You continue to have full access to all academic books, semester previous year question papers, programming solutions, and your personal saved library.
                            </p>

                            <!-- Primary CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${appOrigin}/" target="_blank" style="display: inline-block; padding: 16px 36px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(37, 99, 235, 0.4); letter-spacing: 0.02em;">
                                            Go to ExamFobiya
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            `}

                            <!-- Footer Divider & Signature -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 24px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 4px; font-size: 14px; color: #475569; font-weight: 600;">Best regards,</p>
                                        <p style="margin: 0; font-size: 14px; color: #0f172a; font-weight: 700;">ExamFobiya Administration Team</p>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Bottom Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
                            <p style="margin: 0 0 6px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                This is an automated system-generated email. Please do not reply directly to this email.
                            </p>
                            <p style="margin: 0 0 12px; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                                For any queries, please email <a href="mailto:examfobiya@gmail.com" style="color: #2563eb; text-decoration: underline;">examfobiya@gmail.com</a>.
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #94a3b8;">&copy; ${new Date().getFullYear()} ExamFobiya. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

        const textContent = isPromotion
            ? `Account Notification: You have been promoted to Administrator - ExamFobiya\n\nHello ${cleanUsername},\n\nAn administrator has updated your ExamFobiya account role to Administrator.\n\nYou now have access to administrative features including the Admin Dashboard, content moderation, and user management.\n\nAccess the Admin Dashboard: ${appOrigin}/admin\n\nThis is an automated system-generated email. Please do not reply directly to this email.\nFor any queries, please email examfobiya@gmail.com.\n\nBest regards,\nExamFobiya Administration Team`
            : `Account Notification: Your account role has been updated - ExamFobiya\n\nHello ${cleanUsername},\n\nYour ExamFobiya account role has been updated to Standard User by an administrator.\n\nYou continue to have full access to books, semester question papers, programming solutions, and your personal library.\n\nVisit ExamFobiya: ${appOrigin}/\n\nThis is an automated system-generated email. Please do not reply directly to this email.\nFor any queries, please email examfobiya@gmail.com.\n\nBest regards,\nExamFobiya Administration Team`;

        const data = JSON.stringify({
            sender: { email: senderEmail, name: 'ExamFobiya Administration' },
            to: [{ email: normalizedEmail }],
            subject,
            textContent,
            htmlContent
        });

        const options = {
            hostname: 'api.brevo.com',
            port: 443,
            path: '/v3/smtp/email',
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };

        const https = require('https');
        const apiReq = https.request(options, (apiRes) => {
            let responseData = '';
            apiRes.on('data', (chunk) => { responseData += chunk; });
            apiRes.on('end', () => {
                if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                    console.log(`Role change notification sent to ${normalizedEmail}`);
                    res.status(200).json({ message: `Role change notification email sent successfully to ${normalizedEmail}` });
                } else {
                    console.error('Brevo API Error (Role Change):', responseData);
                    res.status(500).json({ error: 'Failed to send role notification email: ' + responseData });
                }
            });
        });

        apiReq.on('error', (error) => {
            console.error('Network Error (Role Change):', error);
            res.status(500).json({ error: 'Failed to send role notification email: ' + error.message });
        });

        apiReq.write(data);
        apiReq.end();

    } catch (error) {
        console.error('Error in notify-role-change:', error);
        res.status(500).json({ error: error.message || 'Failed to send role change notification.' });
    }
});

// ── IndexNow: notify search engines of content changes ────────────────────────
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'c3b77bf259f243af99818667d9215013';
const INDEXNOW_HOST = 'www.examfobiya.com';

app.post('/api/indexnow/notify', verifyAdminToken, sensitiveActionLimiter, async (req, res) => {
    const { urls } = req.body;
    if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: 'urls array is required' });
    }

    const approvedUrlPrefix = `https://${INDEXNOW_HOST}/`;
    if (urls.some(url => typeof url !== 'string' || !url.startsWith(approvedUrlPrefix))) {
        return res.status(400).json({ error: 'Only canonical site URLs may be submitted.' });
    }

    try {
        const response = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
                host: INDEXNOW_HOST,
                key: INDEXNOW_KEY,
                keyLocation: `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`,
                urlList: urls.slice(0, 10000) // IndexNow allows up to 10,000 URLs per batch
            })
        });

        if (response.ok || response.status === 202) {
            console.log(`IndexNow: submitted ${urls.length} URL(s)`);
            return res.json({ success: true, submitted: urls.length });
        }

        const text = await response.text();
        console.warn(`IndexNow responded ${response.status}: ${text}`);
        return res.status(response.status).json({ error: text });
    } catch (err) {
        console.error('IndexNow notification error:', err.message);
        return res.status(500).json({ error: 'Failed to notify IndexNow' });
    }
});

app.get('/', (req, res) => {
    res.send('ExamFobiya Backend is running');
});

// Start Server
app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
    // Run initial Keep-Alive check on server startup
    checkAndRunKeepAlivePings();
    // Schedule check every 24 hours
    setInterval(() => checkAndRunKeepAlivePings(), 24 * 60 * 60 * 1000);
});

