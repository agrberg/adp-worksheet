import { SiteFooter } from '../components/SiteFooter.tsx';
import { SiteHeader } from '../components/SiteHeader.tsx';
import { SECTIONS } from './sections.ts';

export function DocsApp() {
  return (
    <>
      <SiteHeader heading="ADP Worksheet: instructions" />
      <main className="page">
        {SECTIONS.map((section) => (
          <section key={section.id} id={section.id}>
            <h2>{section.title}</h2>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
