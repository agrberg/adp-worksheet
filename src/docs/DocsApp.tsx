import { useEffect } from 'react';
import { SiteFooter } from '../components/SiteFooter.tsx';
import { SiteHeader } from '../components/SiteHeader.tsx';
import { CONTENT } from './content/index.ts';
import { SECTIONS } from './sections.ts';

/** The page renders after load, so the browser has no section to scroll to when it opens a link with a hash. */
function scrollToHash() {
  let id = '';
  try {
    id = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return;
  }
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  target.scrollIntoView();
  target.focus({ preventScroll: true });
}

export function DocsApp() {
  useEffect(() => {
    scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => window.removeEventListener('hashchange', scrollToHash);
  }, []);

  return (
    <>
      <SiteHeader heading="ADP Worksheet: instructions" />
      <div className="booklet">
        <nav className="toc" aria-label="Contents">
          <ol>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <main>
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="doc-section" tabIndex={-1}>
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
