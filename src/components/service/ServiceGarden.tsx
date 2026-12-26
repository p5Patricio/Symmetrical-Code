import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { ServiceDetail } from '../../data/services';
import { getServiceFlower } from '../../data/flowers';

interface ServiceGardenProps {
  services: ServiceDetail[];
  isEs: boolean;
}

/** The other services: each flower stands on a column of its own colour. */
export default function ServiceGarden({ services, isEs }: ServiceGardenProps) {
  return (
    <ul className="garden">
      {services.map((service, i) => {
        const flower = getServiceFlower(service.slug);
        return (
          <li
            key={service.slug}
            style={
              {
                '--a-dark': service.accentColor,
                '--rise': i / (services.length - 1),
              } as CSSProperties
            }
          >
            <Link to={`/servicios/${service.slug}`} className="garden__link">
              {flower && (
                <img
                  src={`${flower.still}-640w.webp`}
                  alt=""
                  width={640}
                  height={640}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span className="garden__name">{isEs ? service.titleEs : service.titleEn}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
