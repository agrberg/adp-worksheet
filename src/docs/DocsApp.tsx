import { SiteFooter } from '../components/SiteFooter.tsx';
import { SiteHeader } from '../components/SiteHeader.tsx';
import { CONTENT } from './content/index.ts';
import { SECTIONS } from './sections.ts';

export function DocsApp() {
  return (
    <>
      <SiteHeader heading="ADP Worksheet: instructions" />
      <div className="doc-layout">
        <nav className="doc-toc" aria-label="Contents">
          <ol>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <main className="page doc-page">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="doc-section">
              <h2>{section.title}</h2>
              {CONTENT[section.id]}
            </section>
          ))}
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
