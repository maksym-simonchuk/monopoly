type Props = { lines: string[] };

export function Log({ lines }: Props) {
  return (
    <details className="log" open>
      <summary>Події</summary>
      <ol>
        {lines
          .slice(-30)
          .reverse()
          .map((l, i) => (
            <li key={lines.length - i}>{l}</li>
          ))}
      </ol>
    </details>
  );
}
