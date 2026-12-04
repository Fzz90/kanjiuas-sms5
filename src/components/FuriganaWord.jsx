export default function FuriganaWord({ segments, fallbackWord = '', className = '' }) {
  const hasSegments = Array.isArray(segments) && segments.length > 0;
  const classes = ['furigana-word', className].filter(Boolean).join(' ');

  if (!hasSegments) {
    return (
      <span className={classes} lang="ja">
        {fallbackWord}
      </span>
    );
  }

  return (
    <span className={classes} lang="ja">
      {segments.map((segment, index) =>
        segment.reading ? (
          <ruby key={index}>
            {segment.text}
            <rp>(</rp>
            <rt>{segment.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </span>
  );
}
