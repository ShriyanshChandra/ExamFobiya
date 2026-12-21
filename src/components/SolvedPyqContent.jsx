import React, { useEffect, useMemo, useState } from 'react';
import MissingImageFallback from './MissingImageFallback';
import { extractGoogleDriveFileId, optimizeBookImageUrl } from '../utils/imageUtils';

const IMAGE_TAG_REGEX = /<image>\s*([\s\S]*?)\s*<\/image>/gi;

const isValidHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const buildImageCandidates = (rawUrl) => {
  const trimmed = String(rawUrl || '').trim();
  if (!isValidHttpUrl(trimmed)) return [];

  const candidates = [];
  const pushUnique = (url) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  pushUnique(optimizeBookImageUrl(trimmed, 1000));

  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    pushUnique(`https://drive.google.com/thumbnail?id=${driveFileId}&sz=w1000`);
    pushUnique(`https://drive.google.com/uc?export=view&id=${driveFileId}`);
  } else {
    pushUnique(trimmed);
  }

  return candidates;
};

/**
 * Splits Solved PYQ text into ordered text and inline image segments based on
 * `<image>url</image>` tags while leaving non-HTTP(S) text untouched.
 */
export const parseSolvedPyqContent = (value) => {
  const source = String(value || '');
  if (!source) return [];

  const tokens = [];
  let lastIndex = 0;
  let trimLeadingNewline = false;
  IMAGE_TAG_REGEX.lastIndex = 0;

  let match;
  while ((match = IMAGE_TAG_REGEX.exec(source)) !== null) {
    const fullMatch = match[0];
    const innerUrl = (match[1] || '').trim();
    let precedingText = source.slice(lastIndex, match.index);

    if (trimLeadingNewline) {
      precedingText = precedingText.replace(/^\r?\n/, '');
      trimLeadingNewline = false;
    }

    if (isValidHttpUrl(innerUrl)) {
      precedingText = precedingText.replace(/\r?\n$/, '');
      if (precedingText) {
        tokens.push({ type: 'text', value: precedingText });
      }
      tokens.push({ type: 'image', url: innerUrl });
      trimLeadingNewline = true;
    } else {
      const literal = precedingText + fullMatch;
      if (literal) {
        tokens.push({ type: 'text', value: literal });
      }
    }

    lastIndex = match.index + fullMatch.length;
  }

  let trailingText = source.slice(lastIndex);
  if (trimLeadingNewline) {
    trailingText = trailingText.replace(/^\r?\n/, '');
  }
  if (trailingText) {
    tokens.push({ type: 'text', value: trailingText });
  }

  return tokens;
};

/**
 * Removes `<image>...</image>` tags for search matching so raw URLs do not match keywords.
 */
export const stripSolvedPyqImageTags = (value) =>
  String(value || '')
    .replace(IMAGE_TAG_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const hasSolvedPyqImageTags = (value) =>
  /<image>\s*[\s\S]*?\s*<\/image>/i.test(String(value || ''));

const SolvedPyqInlineImage = ({ rawUrl, onMediaChange }) => {
  const candidates = useMemo(() => buildImageCandidates(rawUrl), [rawUrl]);
  const [attemptIndex, setAttemptIndex] = useState(0);

  useEffect(() => {
    setAttemptIndex(0);
  }, [rawUrl]);

  const handleImageError = () => {
    onMediaChange?.();
    setAttemptIndex((prev) => prev + 1);
  };

  if (attemptIndex >= candidates.length) {
    return (
      <span className="solved-pyq-inline-image-wrap solved-pyq-inline-image-error-wrap">
        <MissingImageFallback
          compact
          label="Diagram unavailable"
          caption='Image unavailable. Ensure the Google Drive link allows "Anyone with the link" viewing.'
        />
      </span>
    );
  }

  return (
    <span className="solved-pyq-inline-image-wrap">
      <img
        src={candidates[attemptIndex]}
        alt="Diagram"
        className="solved-pyq-inline-image"
        loading="lazy"
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={handleImageError}
      />
    </span>
  );
};

const SolvedPyqContent = ({ content, onMediaChange }) => {
  const tokens = useMemo(() => parseSolvedPyqContent(content), [content]);

  if (tokens.length === 0) return null;

  return (
    <>
      {tokens.map((token, index) =>
        token.type === 'image' ? (
          <SolvedPyqInlineImage
            key={`img-${index}-${token.url}`}
            rawUrl={token.url}
            onMediaChange={onMediaChange}
          />
        ) : (
          <React.Fragment key={`txt-${index}`}>{token.value}</React.Fragment>
        )
      )}
    </>
  );
};

export default SolvedPyqContent;
