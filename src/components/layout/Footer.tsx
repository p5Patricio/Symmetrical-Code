import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import IconMail from '~icons/lucide/mail';
import IconClock from '~icons/lucide/clock';
import IconMapPin from '~icons/lucide/map-pin';
import IconCopy from '~icons/lucide/copy';
import IconCheck from '~icons/lucide/check';
import { CONTACT_EMAIL, WHATSAPP_URL } from '../../data/contact';
import Button from '../ui/Button';
import Logo3D from '../ui/Logo3D';

const EMAIL = CONTACT_EMAIL;

/** Brand icons from svgl.app, self-hosted in public/icons/social (strict CSP). */
const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://www.instagram.com/symmetrical.code', icon: '/icons/social/instagram-icon.svg' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/symmetrical-code', icon: '/icons/social/linkedin.svg' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61591503452553', icon: '/icons/social/facebook-icon.svg' },
  { label: 'WhatsApp', href: WHATSAPP_URL, icon: '/icons/social/whatsapp-icon.svg' },
];

export default function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard unavailable: the address stays visible and selectable.
    }
  };

  const contactItems = [
    { icon: IconMail, text: EMAIL, copy: true },
    { icon: IconClock, text: t('footer.schedule'), copy: false },
    { icon: IconMapPin, text: t('footer.location'), copy: false },
  ];

  return (
    <footer id="footer" className="footer" style={{ marginTop: 'auto' }}>
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="footer-grid">
          {/* Brand */}
          <div className="footer-brand">
            <Logo3D
              alt="Symmetrical Code"
              className="cursor-pointer"
              style={{ width: 96, height: 96 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            />
          </div>

          {/* Contact */}
          <div>
            <h2 className="footer-heading">{t('footer.contact_title')}</h2>
            <ul className="flex flex-col gap-4">
              {contactItems.map(({ icon: Icon, text, copy }) => (
                <li key={text} className="flex items-center gap-3">
                  <Icon width={16} height={16} className="text-accent-blue shrink-0" aria-hidden="true" />
                  {copy ? (
                    <a href={`mailto:${text}`} className="footer-contact-text footer-contact-link">
                      {text}
                    </a>
                  ) : (
                    <span className="footer-contact-text">{text}</span>
                  )}
                  {copy && (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label={t('footer.contact_copy_email')}
                        title={t('footer.contact_copy_email')}
                        className={`footer-copy ${copiedEmail ? 'is-copied' : ''}`}
                      >
                        {copiedEmail ? <IconCheck width={11} height={11} /> : <IconCopy width={11} height={11} />}
                      </button>
                      <span className="sr-only" aria-live="polite">
                        {copiedEmail ? t('footer.email_copied') : ''}
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Project */}
          <div className="flex flex-col">
            <h2 className="footer-heading">{t('footer.project_title')}</h2>
            <p className="text-lg font-bold text-text tracking-tight mb-1">{t('footer.project_headline')}</p>
            <p className="text-[15px] font-semibold text-accent-blue mb-2">{t('footer.project_sub')}</p>
            <p className="text-[13px] text-muted leading-relaxed mb-4">{t('footer.project_desc')}</p>
            <Button
              variant="primary"
              size="md"
              href={WHATSAPP_URL}
              external
              leadingIcon={<img src="/icons/social/whatsapp-icon.svg" alt="" width={16} height={16} />}
              className="w-full mt-auto"
            >
              {t('footer.cta')}
            </Button>
          </div>

          {/* Social */}
          <div>
            <h2 className="footer-heading">{t('footer.follow')}</h2>
            <ul className="flex flex-wrap gap-2.5">
              {SOCIAL_LINKS.map(({ label, href, icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="footer-social"
                  >
                    <img src={icon} alt="" width={20} height={20} loading="lazy" decoding="async" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Symmetrical Code</span>
          <div className="flex items-center gap-5">
            {(
              [
                { to: '/terminos', label: t('footer.terms') },
                { to: '/privacidad', label: t('footer.privacy') },
              ] as const
            ).map(({ to, label }) => (
              <Link key={to} to={to} className="footer-link" aria-current={pathname === to ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .footer {
          border-top: 1px solid var(--line);
          padding-top: 40px;
        }
        .footer-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 32px;
          padding-bottom: 32px;
        }
        @media (min-width: 640px) {
          .footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1024px) {
          .footer-grid {
            grid-template-columns: auto minmax(0, 1.15fr) minmax(0, 1fr) auto;
            gap: 56px;
            align-items: start;
          }
        }
        .footer-brand { display: flex; align-items: flex-start; }

        .footer-heading {
          font-family: var(--ff-mono);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--brand-blue-text);
          margin-bottom: 18px;
        }
        .footer-contact-text { font-size: 13px; font-weight: 500; color: var(--text); }
        .footer-contact-link:hover,
        .footer-contact-link:focus-visible { color: var(--brand-blue-text); }

        .footer-copy {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          margin-left: auto;
          border: 1px solid var(--line);
          color: var(--muted);
          transition: color 0.2s ease, border-color 0.2s ease;
        }
        .footer-copy:hover { color: var(--text); border-color: var(--line-2); }
        .footer-copy.is-copied { color: var(--brand-blue-text); border-color: var(--brand-blue); }

        .footer-social {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border: 1px solid var(--line);
          background: var(--surface, transparent);
          transition: border-color 0.2s ease, transform 0.2s ease;
        }
        .footer-social:hover,
        .footer-social:focus-visible { border-color: var(--line-2); transform: translateY(-2px); }

        .footer-bottom {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px 24px;
          padding: 16px 0 20px;
          border-top: 1px solid var(--line);
          font-size: 12.5px;
          color: var(--muted);
        }
        .footer-link { color: var(--muted); transition: color 0.18s ease; }
        .footer-link:hover,
        .footer-link:focus-visible,
        .footer-link[aria-current='page'] { color: var(--text); }

        @media (prefers-reduced-motion: reduce) {
          .footer-copy, .footer-social, .footer-link { transition: none; }
          .footer-social:hover { transform: none; }
        }
      ` }} />
    </footer>
  );
}
