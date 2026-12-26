import type { CSSProperties } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ClosingSection from '../components/sections/ClosingSection';
import AccentField from '../components/service/AccentField';
import ServiceGarden from '../components/service/ServiceGarden';
import ServiceHero from '../components/service/ServiceHero';
import Button from '../components/ui/Button';
import { servicesData } from '../data/services';
import { getServiceFlower } from '../data/flowers';
import { getServiceTechLogo, isMonoDarkLogo } from '../data/techLogos';
import { whatsappUrl } from '../data/contact';
import './ServiceDetailPage.css';

export default function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  const isEs = (i18n?.resolvedLanguage || i18n?.language || 'es').startsWith('es');

  const index = servicesData.findIndex((s) => s.slug === slug);
  const service = servicesData[index];
  const flower = service && getServiceFlower(service.slug);

  if (!service || !flower) {
    return (
      <main className="min-h-screen bg-ink text-text flex flex-col items-center justify-center p-6 text-center gap-4">
        <h1 className="lp-title">{t('serviceDetail.not_found_title')}</h1>
        <p className="lp-sub">{t('serviceDetail.not_found_desc')}</p>
        <Button to="/#services" variant="primary">
          {t('serviceDetail.not_found_cta')}
        </Button>
      </main>
    );
  }

  const title = isEs ? service.titleEs : service.titleEn;
  const description = isEs ? service.shortDescEs : service.shortDescEn;
  const url = `https://www.symmetricalcode.com/servicios/${service.slug}`;
  const whatsapp = whatsappUrl(t('serviceDetail.whatsapp_quote_message', { title }));
  // The next service comes first, cycling back to the start of the list.
  const others = [...servicesData.slice(index + 1), ...servicesData.slice(0, index)];

  return (
    <div
      className="sv"
      style={{ '--a-dark': service.accentColor, '--a-light': service.accentColorLight } as CSSProperties}
    >
      <Helmet>
        <title>{`${title} — Symmetrical Code`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={`${title} — Symmetrical Code`} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
      </Helmet>
      <a href="#main" className="skip-link">
        {t('a11y.skip')}
      </a>
      <Navbar />

      <main id="main" tabIndex={-1}>
        {/* A new service is a new scene: the key restarts the flower and the entrance. */}
        <ServiceHero
          key={service.slug}
          title={title}
          lead={description}
          statement={isEs ? service.taglineEs : service.taglineEn}
          whatsapp={whatsapp}
          flower={flower}
          flowerAlt={t('serviceDetail.flower_alt', { name: isEs ? flower.nameEs : flower.nameEn })}
          accent={service.accentColor}
          accentDeep={service.accentColorLight}
        />

        <section className="sv-split sv-solve">
          <h2 className="lp-title">{t('serviceDetail.solutions_title')}</h2>
          <ul>
            {service.practicalSolutions.map((solution) => (
              <li key={solution.titleEs} className="sv-solve__item">
                <h3>{isEs ? solution.titleEs : solution.titleEn}</h3>
                <p>{isEs ? solution.descriptionEs : solution.descriptionEn}</p>
              </li>
            ))}
          </ul>
        </section>

        <AccentField id="deliverables">
          <h2 className="lp-title">{t('serviceDetail.deliverables_title')}</h2>
          <ul className="field__list">
            {(isEs ? service.deliverablesEs : service.deliverablesEn).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </AccentField>

        <section className="sv-split">
          <h2 className="lp-title">{t('serviceDetail.for_title')}</h2>
          <ul className="sv-for">
            {(isEs ? service.whoIsItForEs : service.whoIsItForEn).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="sv-stack">
          <h2 className="lp-title">{t('serviceDetail.stack_title')}</h2>
          <ul>
            {service.techStack.map(({ name }) => {
              const Logo = getServiceTechLogo(name);
              return (
                <li key={name}>
                  {Logo && <Logo aria-hidden="true" className={isMonoDarkLogo(Logo) ? 'logo--mono' : undefined} />}
                  {name}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="sv-split">
          <h2 className="lp-title">{t('serviceDetail.faq_title')}</h2>
          <div>
            {service.faqs.map((faq) => (
              <details key={faq.questionEs} className="sv-faq">
                <summary>{isEs ? faq.questionEs : faq.questionEn}</summary>
                <p>{isEs ? faq.answerEs : faq.answerEn}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="sv-others">
          <h2 className="lp-title">{t('serviceDetail.others_title')}</h2>
          <ServiceGarden services={others} isEs={isEs} />
        </section>

        <ClosingSection whatsapp={whatsapp} />
      </main>
      <Footer />
    </div>
  );
}
