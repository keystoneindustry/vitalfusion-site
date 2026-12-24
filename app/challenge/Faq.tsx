type Item = { q: string; a: string };

export default function Faq({ items }: { items: readonly Item[] }) {
  return (
    <div className="ch-faq">
      {items.map((f) => (
        <details key={f.q}><summary>{f.q}<span aria-hidden>+</span></summary><p>{f.a}</p></details>
      ))}
    </div>
  );
}
