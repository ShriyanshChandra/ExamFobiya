import React, { useEffect, useState } from 'react';

const DESCRIPTION_MATH_PATTERN = /(\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\$[^$\n]+\$)/g;
const RAW_MATH_LINE_PATTERN = /\\(?:pi|times|frac|text|circ|sqrt)|[A-Za-z0-9)\]]\^(?:\{[^}]+\}|[0-9-]+)|[A-Za-z0-9)\]]_\{[^}]+\}/;
const ANY_MATH_PATTERN = /(\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\$[^$\n]+\$|\\(?:pi|times|frac|text|circ|sqrt)|[A-Za-z0-9)\]]\^(?:\{[^}]+\}|[0-9-]+)|[A-Za-z0-9)\]]_\{[^}]+\})/;

let katexLoaderPromise = null;
let loadedKatex = null;

const loadKatex = () => {
  if (loadedKatex) return Promise.resolve(loadedKatex);
  if (!katexLoaderPromise) {
    katexLoaderPromise = Promise.all([
      import('katex'),
      import('katex/dist/katex.min.css'),
    ]).then(([katexModule]) => {
      loadedKatex = katexModule.default || katexModule;
      return loadedKatex;
    });
  }
  return katexLoaderPromise;
};

const renderMathWithKatex = (katexLib, expression, key, displayMode = false) => {
  if (!katexLib) {
    return <React.Fragment key={key}>{expression}</React.Fragment>;
  }

  try {
    const renderedMath = katexLib.renderToString(expression.trim(), {
      displayMode,
      throwOnError: false,
    });

    return (
      <span
        key={key}
        className={displayMode ? 'solution-description-math solution-description-math-display' : 'solution-description-math'}
        dangerouslySetInnerHTML={{ __html: renderedMath }}
      />
    );
  } catch {
    return <React.Fragment key={key}>{expression}</React.Fragment>;
  }
};

const renderDescriptionText = (text, keyPrefix, katexLib) =>
  text.split('\n').map((line, lineIndex, lines) => {
    const isRawMathLine = RAW_MATH_LINE_PATTERN.test(line);

    return (
      <React.Fragment key={`${keyPrefix}-line-${lineIndex}`}>
        {isRawMathLine ? renderMathWithKatex(katexLib, line, `${keyPrefix}-math-${lineIndex}`) : line}
        {lineIndex < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });

const DescriptionWithMath = ({ description }) => {
  const source = String(description || '');
  const hasMath = ANY_MATH_PATTERN.test(source);
  const [katexLib, setKatexLib] = useState(() => loadedKatex);

  useEffect(() => {
    if (!hasMath || katexLib) return undefined;
    let active = true;
    loadKatex()
      .then((mod) => {
        if (active) setKatexLib(mod);
      })
      .catch((err) => {
        console.warn('Failed to load KaTeX renderer:', err);
      });
    return () => {
      active = false;
    };
  }, [hasMath, katexLib]);

  const parts = source.split(DESCRIPTION_MATH_PATTERN);

  return (
    <>
      {parts.map((part, index) => {
        const isDisplayMath = part.startsWith('$$') && part.endsWith('$$');
        const isInlineMath =
          (part.startsWith('$') && part.endsWith('$')) ||
          (part.startsWith('\\(') && part.endsWith('\\)'));

        if (!isDisplayMath && !isInlineMath) {
          return (
            <React.Fragment key={`description-text-${index}`}>
              {renderDescriptionText(part, `description-${index}`, katexLib)}
            </React.Fragment>
          );
        }

        const expression = isDisplayMath
          ? part.slice(2, -2).trim()
          : part.startsWith('\\(')
            ? part.slice(2, -2).trim()
            : part.slice(1, -1).trim();

        return renderMathWithKatex(katexLib, expression, `description-math-${index}`, isDisplayMath);
      })}
    </>
  );
};

export default DescriptionWithMath;
