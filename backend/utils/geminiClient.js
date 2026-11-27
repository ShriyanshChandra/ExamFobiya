const { GoogleGenerativeAI } = require('@google/generative-ai');

const DEFAULT_MODEL_CHAIN = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3-flash-preview',
    'gemini-3.7-flash',
];

let cachedClient = null;
let cachedApiKey = null;

/**
 * Returns the ordered, deduplicated Gemini model preference list.
 * Prepends process.env.GEMINI_MODEL if configured.
 *
 * @returns {string[]}
 */
const getGeminiModelChain = () => {
    const envModel = (process.env.GEMINI_MODEL || '').trim();
    const candidates = envModel ? [envModel, ...DEFAULT_MODEL_CHAIN] : DEFAULT_MODEL_CHAIN;
    return Array.from(new Set(candidates.filter(Boolean)));
};

/**
 * Returns a shared GoogleGenerativeAI client for the active GEMINI_API_KEY.
 *
 * @returns {GoogleGenerativeAI}
 */
const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        const err = new Error('GEMINI_API_KEY is not configured');
        err.status = 500;
        throw err;
    }

    if (!cachedClient || cachedApiKey !== apiKey) {
        cachedClient = new GoogleGenerativeAI(apiKey);
        cachedApiKey = apiKey;
    }

    return cachedClient;
};

/**
 * Extracts an HTTP status code from a GoogleGenerativeAI error or message.
 *
 * @param {Error} error
 * @returns {number}
 */
const getGeminiErrorStatus = (error) => {
    if (typeof error?.status === 'number' && error.status >= 400) {
        return error.status;
    }
    const msg = String(error?.message || '');
    const match = msg.match(/\[(\d{3})\s+[^\]]+\]/);
    if (match) {
        return Number(match[1]);
    }
    if (/high demand|overloaded|service unavailable/i.test(msg)) return 503;
    if (/rate limit|quota|resource exhausted/i.test(msg)) return 429;
    return 500;
};

/**
 * Determines whether a Gemini failure is a transient capacity/rate/model availability
 * issue that should try the next fallback model rather than failing immediately.
 *
 * @param {Error} error
 * @returns {boolean}
 */
const isRetryableModelError = (error) => {
    const status = getGeminiErrorStatus(error);
    const msg = String(error?.message || '');

    if (status === 400 || status === 401 || status === 403 || /api key|permission denied|unauthorized/i.test(msg)) {
        return false;
    }

    if (status === 404 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
        return true;
    }

    return /high demand|service unavailable|overloaded|temporarily unavailable|resource exhausted|rate limit|econnreset|etimedout/i.test(msg);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Invokes Gemini generateContent with automatic fallback across backup Flash models
 * when a model returns 503 Service Unavailable, 429 rate-limit, or 404 model unavailability.
 *
 * @param {string|Array} prompt
 * @param {Object} [options]
 * @param {string[]} [options.models] - Explicit ordered model list override
 * @param {number} [options.retryDelayMs=300] - Delay before falling back to next model
 * @returns {Promise<{ text: string, modelName: string, result: Object }>}
 */
const generateContentWithFallback = async (prompt, options = {}) => {
    const client = getGeminiClient();
    const models = Array.isArray(options.models) && options.models.length > 0
        ? options.models
        : getGeminiModelChain();
    const retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 300;

    let lastError = null;

    for (let i = 0; i < models.length; i++) {
        const modelName = models[i];
        try {
            const model = client.getGenerativeModel({ model: modelName });
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            return { text, modelName, result };
        } catch (error) {
            lastError = error;
            const shouldRetryNext = isRetryableModelError(error) && i < models.length - 1;
            if (!shouldRetryNext) {
                throw error;
            }
            const status = getGeminiErrorStatus(error);
            console.warn(
                `[Gemini] Model "${modelName}" failed (HTTP ${status}): ${error.message}. Falling back to "${models[i + 1]}".`
            );
            if (retryDelayMs > 0) {
                await sleep(retryDelayMs);
            }
        }
    }

    throw lastError || new Error('All Gemini models failed to generate a response.');
};

module.exports = {
    DEFAULT_MODEL_CHAIN,
    getGeminiModelChain,
    getGeminiClient,
    getGeminiErrorStatus,
    isRetryableModelError,
    generateContentWithFallback,
};
