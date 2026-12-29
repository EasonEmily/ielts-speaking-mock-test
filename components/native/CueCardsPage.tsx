import { renderCopy } from './Copy';
import { Cards, Faq, Section } from '@/components/Layout';
import { SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { uiStringsFor } from '@/lib/ui-strings';
import type { NativeRouteProps } from './registry';

export default function CueCardsPage({ config, content, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const { sections, h1, heroText, faq } = content;
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="paper lesson" data-layout="feature">
        <article>
          <header className="paper-title">
            <h1>{h1}</h1>
            <p>{renderCopy(heroText || '')}</p>
          </header>
          <div className="session-notes">
            {sections.map((s) => (
              <Section key={s.id} id={s.id} title={s.title}>
                {(s.body || '').split(/\n\n+/).map((paragraph, index) => (
                  <p key={index}>{renderCopy(paragraph)}</p>
                ))}
                {s.items?.length ? (
                  <Cards>
                    {s.items.map((item) => (
                      <article key={item.title}>
                        <h3>{item.title}</h3>
                        <p>{renderCopy(item.body)}</p>
                      </article>
                    ))}
                  </Cards>
                ) : null}
                {s.id === 'open-the-mock' ? <a className="quiet" href="/">{t.returnPractice}</a> : null}
              </Section>
            ))}
            {faq?.length ? (
              <Section id="questions" title="Questions">
                <Faq items={faq.map((item) => ({ question: item.question, answer: renderCopy(item.answer) }))} />
              </Section>
            ) : null}
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
