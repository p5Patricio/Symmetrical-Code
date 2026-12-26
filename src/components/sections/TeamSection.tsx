import { useTranslation } from 'react-i18next';
import ProximityText from '../ui/ProximityText';
import './TeamSection.css';

interface Institution {
  id: string;
  name: string;
}

interface TeamMember {
  name: string;
  role?: string;
  url: string;
  domain: string;
}

/** `scale` balances the ink of each logo, since every file carries different padding. */
const LOGOS: Record<string, { src: string; darkSrc?: string; scale: number }> = {
  ugto: { src: '/images/institutions/ugto.webp', scale: 0.92 },
  santander: {
    src: '/images/institutions/santander.webp',
    darkSrc: '/images/institutions/santander-dark.webp',
    scale: 0.95,
  },
  aws: { src: '/images/institutions/aws.webp', scale: 0.62 },
  udemy: { src: '/images/institutions/udemy.webp', darkSrc: '/images/institutions/udemy-dark.webp', scale: 0.46 },
};

export default function TeamSection() {
  const { t } = useTranslation();
  const rawMembers = t('team.members', { returnObjects: true });
  const members = Array.isArray(rawMembers) ? (rawMembers as TeamMember[]) : [];
  const rawInstitutions = t('team.institutions', { returnObjects: true });
  const institutions = Array.isArray(rawInstitutions) ? (rawInstitutions as Institution[]) : [];

  return (
    <section id="team" className="crew">
      <div className="lp-head">
        <h2 className="lp-title">{t('team.title')}</h2>
        <p className="lp-sub">{t('team.subtitle')}</p>
      </div>

      <ul className="crew__list">
        {members.map((member) => (
          <li key={member.name}>
            <a
              className="crew__member"
              href={member.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('team.members_link_aria', { name: member.name })}
            >
              <ProximityText text={member.name} className="crew__name" />
              <span className="crew__meta">
                {member.role && <span className="crew__role">{member.role}</span>}
                <span className="crew__domain">{member.domain}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="crew__schools">
        <h3>{t('team.institutions_title')}</h3>
        <ul>
          {institutions.map(({ id, name }) => {
            const logo = LOGOS[id];
            if (!logo) return null;
            return (
              <li key={id} style={{ ['--logo-scale' as string]: logo.scale }}>
                <img
                  className={logo.darkSrc ? 'crew__logo--light' : undefined}
                  src={logo.src}
                  alt={name}
                  loading="lazy"
                  decoding="async"
                />
                {logo.darkSrc && (
                  <img className="crew__logo--dark" src={logo.darkSrc} alt={name} loading="lazy" decoding="async" />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
