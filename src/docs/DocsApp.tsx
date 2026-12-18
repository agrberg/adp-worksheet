import { SECTIONS } from './sections.ts';

export function DocsApp() {
  return (
    <main>
      <h1>ADP Worksheet: instructions</h1>
      {SECTIONS.map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
        </section>
      ))}
    </main>
  );
}
