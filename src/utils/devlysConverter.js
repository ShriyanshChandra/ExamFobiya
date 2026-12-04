/**
 * Converts legacy DevLys 010 (Kruti Dev 010 layout) ASCII-encoded Hindi text
 * into standard Unicode Devanagari while preserving embedded `<image>...</image>` tags.
 */

const DEVLYS_REPLACEMENTS = [
  // Three-character / multi-character vowel & conjunct sequences first
  ['Q+Z', 'फ़र्'],
  ['d+Z', 'क़र्'],
  ['t+Z', 'ज़र्'],
  ['M+Z', 'ड़र्'],
  ['<+Z', 'ढ़र्'],
  ['vkS', 'औ'],
  ['vks', 'ओ'],
  ['vk', 'आ'],
  [',s', 'ऐ'],
  ['bZ', 'ई'],
  ['mQ', 'ऊ'],
  ['d+', 'क़'],
  ['[k+', 'ख़'],
  ['x+', 'ग़'],
  ['t+', 'ज़'],
  ['M+', 'ड़'],
  ['<+', 'ढ़'],
  ['Q+', 'फ़'],
  [';+', 'य़'],
  ['j+', 'ऱ'],
  ['u+', 'ऩ'],
  ['Ê', 'ह्व'],
  ['Ú', 'ह्म'],
  ['Û', 'ह्य'],
  ['Ü', 'ह्ल'],
  ['Ý', 'फ्र'],
  ['Þ', 'ट्ट'],
  ['ß', 'ट्ठ'],
  ['à', 'ड्ड'],
  ['á', 'ड्ढ'],
  ['â', 'द्ध'],
  ['ã', 'द्य'],
  ['ä', 'द्व'],
  ['å', 'क्त'],
  ['æ', 'क्र'],
  ['ç', 'ख्र'],
  ['è', 'ग्र'],
  ['é', 'घ्र'],
  ['ê', 'ज्र'],
  ['ë', 'ट्र'],
  ['ì', 'ठ्र'],
  ['í', 'ड्र'],
  ['î', 'ढ्र'],
  ['ï', 'त्र'],
  ['ð', 'द्र'],
  ['ñ', 'ध्र'],
  ['ò', 'प्र'],
  ['ó', 'फ्र'],
  ['ô', 'ब्र'],
  ['õ', 'भ्र'],
  ['ö', 'म्र'],
  ['÷', 'य्र'],
  ['ø', 'व्र'],
  ['ù', 'श्र'],
  ['ú', 'स्र'],
  ['û', 'ह्र'],
  ['ü', 'क्ष्र'],
  ['ý', 'ज्ञ्र'],
  ['þ', 'श्र'],
  ['ÿ', 'हृ'],

  // Two-character DevLys forms (half-consonant + aa-matra = full consonant, etc.)
  ['[k', 'ख'],
  ['Xk', 'ग'],
  ['?k', 'घ'],
  ['Pk', 'च'],
  ['Tk', 'ज'],
  ['>k', 'झ'],
  ['.k', 'ण'],
  ['Fk', 'थ'],
  ['èk', 'ध'],
  ['Uk', 'न'],
  ['Ik', 'प'],
  ['Ck', 'ब'],
  ['Hk', 'भ'],
  ['Ek', 'म'],
  [';k', 'या'],
  ['Yk', 'ल'],
  ['Ok', 'व'],
  ['\'k', 'श'],
  ['"k', 'ष'],
  ['Lk', 'स'],
  ['{k', 'क्ष'],
  ['=k', 'त्र'],
  ['Jk', 'ज्ञ'],
  ['|k', 'द्या'],
  ['}k', 'द्वा'],
  ['Ø', 'क्र'],
  ['Ù', 'त्त'],
  ['Ì', 'द्द'],
  ['ª', '्र'],
  ['¶', 'फ्'],
  ['Å', 'ऊ'],
  ['Í', 'ट्ट'],
  ['Î', 'ठ्ठ'],
  ['Ï', 'ड्ड'],
  ['Ð', 'ड्ढ'],
  ['Ñ', 'कृ'],
  ['Ò', 'भ'],
  ['Ó', 'ो'],
  ['Ô', 'ौ'],
  ['Õ', 'ँ'],
  ['Ö', 'ः'],
  ['×', '×'],
  ['Ùk', 'त्त'],
  ['Úk', 'ह्मा'],
  ['~', '्'],
  ['z', '्र'],
  ['kS', 'ौ'],
  ['ks', 'ो'],
  ['kW', 'ॉ'],
  ['k', 'ा'],
  ['h', 'ी'],
  ['q', 'ु'],
  ['w', 'ू'],
  ['`', 'ृ'],
  ['s', 'े'],
  ['S', 'ै'],
  ['a', 'ं'],
  ['¡', 'ँ'],
  ['W', 'ॅ'],
  ['%', 'ः'],
  ['¡', 'ँ'],

  // Single-character consonants, vowels & symbols
  ['d', 'क'],
  ['D', 'क्'],
  ['[', 'ख्'],
  ['x', 'ग'],
  ['X', 'ग्'],
  ['?', 'घ्'],
  ['³', 'ङ'],
  ['p', 'च'],
  ['P', 'च्'],
  ['N', 'छ'],
  ['t', 'ज'],
  ['T', 'ज्'],
  ['>', 'झ्'],
  ['¥', 'ञ'],
  ['V', 'ट'],
  ['B', 'ठ'],
  ['M', 'ड'],
  ['<', 'ढ'],
  ['.', 'ण्'],
  ['r', 'त'],
  ['R', 'त्'],
  ['F', 'थ्'],
  ['n', 'द'],
  ['/', 'ध्'],
  ['u', 'न'],
  ['U', 'न्'],
  ['i', 'प'],
  ['I', 'प्'],
  ['Q', 'फ'],
  ['¶', 'फ्'],
  ['c', 'ब'],
  ['C', 'ब्'],
  ['H', 'भ्'],
  ['e', 'म'],
  ['E', 'म्'],
  [';', 'य'],
  ['j', 'र'],
  ['y', 'ल'],
  ['Y', 'ल्'],
  ['o', 'व'],
  ['O', 'व्'],
  ["'", 'श्'],
  ['"', 'ष्'],
  ['l', 'स'],
  ['L', 'स्'],
  ['g', 'ह'],
  ['G', 'ह्'],
  ['{', 'क्ष्'],
  ['=', 'त्र'],
  ['J', 'ज्ञ'],
  ['|', 'द्य'],
  ['}', 'द्व'],
  ['v', 'अ'],
  ['b', 'इ'],
  ['m', 'उ'],
  ['_', 'ऋ'],
  [',', 'ए'],
  ['A', '।'],
  ['\\', '?'],
  ['&', '-'],
  ['^', '‘'],
  ['*', '’'],
  [']', ','],
  ['¼', '('],
  ['½', ')'],
  ['@', '/'],
  ['$', '+'],
  ['#', 'रु'],
  [':', 'रू'],
  [')', 'द्ध']
];

const SORTED_REPLACEMENTS = [...DEVLYS_REPLACEMENTS].sort(
  (a, b) => b[0].length - a[0].length
);

const DEVNAGARI_MATRAS = new Set([
  'ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै', 'ो', 'ौ', 'ॉ', 'ॅ', 'ं', 'ँ', 'ः', '्', '़'
]);

const isConsonant = (ch) => {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return (code >= 0x0915 && code <= 0x0939) || (code >= 0x0958 && code <= 0x095f);
};

const isHalfStop = (ch) => ch === '्';

const convertDevLysSegment = (input) => {
  if (!input) return '';

  // Preprocess legacy punctuation/special combinations before scanning
  let src = String(input)
    .replace(/\^\^/g, '“')
    .replace(/\*\*/g, '”');

  // Wait: handle DevLys character-by-character using longest-prefix match,
  // preserving 'f' (chhoti i) and 'Z' (reph) markers for positional reordering!
  const F_MARKER = '\uE001';
  const Z_MARKER = '\uE002';

  let out = '';
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === 'f') {
      out += F_MARKER;
      i += 1;
      continue;
    }
    if (ch === 'Z') {
      out += Z_MARKER;
      i += 1;
      continue;
    }

    let matched = false;
    for (const [legacy, unicode] of SORTED_REPLACEMENTS) {
      if (src.startsWith(legacy, i)) {
        out += unicode;
        i += legacy.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += ch;
      i += 1;
    }
  }

  // Clean accidental double viramas or virama + vowel sign artifacts from half+full combos
  out = out
    .replace(/्ा/g, '')
    .replace(/्े/g, 'े')
    .replace(/्ै/g, 'ै')
    .replace(/्ो/g, 'ो')
    .replace(/्ौ/g, 'ौ')
    .replace(/्ॉ/g, 'ॉ')
    .replace(/्ी/g, 'ी')
    .replace(/्ु/g, 'ु')
    .replace(/्ू/g, 'ू')
    .replace(/्ृ/g, 'ृ')
    .replace(/ाे/g, 'ो')
    .replace(/ाै/g, 'ौ')
    .replace(/ाॅ/g, 'ॉ')
    .replace(/अा/g, 'आ')
    .replace(/आे/g, 'ओ')
    .replace(/आै/g, 'औ')
    .replace(/आॅ/g, 'ऑ')
    .replace(/एे/g, 'ऐ')
    .replace(/इर्/g, 'ई')
    .replace(/उफ/g, 'ऊ');

  // Reorder F_MARKER (chhoti 'ि' written BEFORE consonant cluster in DevLys)
  let chars = Array.from(out);
  for (let idx = 0; idx < chars.length; idx++) {
    if (chars[idx] !== F_MARKER) continue;
    let pos = idx + 1;
    // Skip any leading half-consonants (C + ्) up to the base consonant
    while (pos < chars.length) {
      if (isConsonant(chars[pos])) {
        pos++;
        if (pos < chars.length && chars[pos] === '़') pos++;
        if (pos < chars.length && isHalfStop(chars[pos])) {
          pos++;
          continue;
        }
        break;
      }
      break;
    }
    // Insert 'ि' right after base consonant (+ nukta)
    chars.splice(idx, 1);
    chars.splice(pos - 1, 0, 'ि');
  }

  // Ensure anusvara/candrabindu (ं / ँ) follows vowel matras rather than preceding them (e.g. gaS -> हैं)
  let withF = chars
    .join('')
    .replace(/([ंँ])([ािीुूृेैोौॉॅ])/g, '$2$1')
    .replace(/ि([ंँ])([क-हक़-य़])/g, 'ि$2$1');
  // Handle reph before matras/consonant cluster: scan left from Z_MARKER
  chars = Array.from(withF);
  for (let idx = 0; idx < chars.length; idx++) {
    if (chars[idx] !== Z_MARKER) continue;
    let start = idx - 1;
    while (start >= 0 && DEVNAGARI_MATRAS.has(chars[start])) {
      start--;
    }
    if (start >= 0 && isConsonant(chars[start])) {
      // Walk backward across preceding conjuncts (C + ्)
      while (start >= 2 && isHalfStop(chars[start - 1]) && isConsonant(chars[start - 2])) {
        start -= 2;
      }
      chars.splice(idx, 1);
      chars.splice(start, 0, 'र', '्');
      idx += 1;
    } else {
      chars[idx] = 'र्';
    }
  }

  return chars
    .join('')
    .replace(/\uE001|\uE002/g, '')
    .replace(/([ंँ])([ािीुूृेैोौॉॅ])/g, '$2$1');
};

const IMAGE_TAG_SPLIT_PATTERN = /(<image>\s*[\s\S]*?\s*<\/image>)/gi;
const IMAGE_TAG_CHECK_PATTERN = /^<image>\s*[\s\S]*?\s*<\/image>$/i;

/**
 * Converts DevLys 010 ASCII text to Unicode Devanagari (for Noto Sans Devanagari),
 * keeping any inline `<image>...</image>` tags unmodified.
 */
export const convertDevLysToUnicode = (text) => {
  const source = String(text ?? '');
  if (!source) return '';

  return source
    .split(IMAGE_TAG_SPLIT_PATTERN)
    .map((part) => (IMAGE_TAG_CHECK_PATTERN.test(part) ? part : convertDevLysSegment(part)))
    .join('');
};
