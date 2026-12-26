import type { Lang } from '../i18n';
import type { PageKey } from '../i18n/routes';

/** Single source of truth for the title and description of every page. */
export interface PageSeo {
  title: string;
  description: string;
}

const SEO: Record<PageKey, Record<Lang, PageSeo>> = {
  home: {
    es: {
      title: 'Symmetrical Code — Estudio de desarrollo de software',
      description:
        'Estudio de desarrollo de software en Guanajuato, México. Desarrollamos soluciones digitales a medida con altos estándares de arquitectura y diseño.',
    },
    en: {
      title: 'Symmetrical Code — Software development studio',
      description:
        'A software development studio in Guanajuato, Mexico. We design and build systems, websites and apps around your business.',
    },
  },
  projects: {
    es: {
      title: 'Proyectos | Symmetrical Code',
      description:
        'Portafolio de sistemas y aplicaciones desarrolladas por Symmetrical Code: software empresarial, plataformas web y soluciones de alto rendimiento.',
    },
    en: {
      title: 'Projects | Symmetrical Code',
      description:
        'Systems, websites and apps designed and built by Symmetrical Code, with real screens from each project.',
    },
  },
  'service/software-empresarial': {
    es: {
      title: 'Software Empresarial y Modernización de Sistemas | Symmetrical Code',
      description:
        'Digitalización de operaciones, ERPs y CRMs a medida, y modernización de sistemas viejos sin perder tus datos históricos.',
    },
    en: {
      title: 'Enterprise Software & Legacy Modernization | Symmetrical Code',
      description:
        'Custom ERPs, CRMs and internal systems, and modernization of legacy software without losing your historical data.',
    },
  },
  'service/inteligencia-artificial': {
    es: {
      title: 'Inteligencia Artificial y Automatización de Procesos | Symmetrical Code',
      description:
        'Implementación práctica de inteligencia artificial, agentes autónomos y automatización inteligente para optimizar operaciones empresariales.',
    },
    en: {
      title: 'AI Implementation for Business | Symmetrical Code',
      description:
        'Assistants that answer from your own data, automated document reading and practical AI automation for your business.',
    },
  },
  'service/desarrollo-web-movil': {
    es: {
      title: 'Desarrollo Web & Móvil de Alto Rendimiento | Symmetrical Code',
      description:
        'Desarrollo de sitios web, experiencias 3D interactivas en web, tiendas en línea y apps móviles iOS y Android con arquitectura limpia.',
    },
    en: {
      title: 'Web & Mobile App Development | Symmetrical Code',
      description:
        'Fast websites, interactive 3D web experiences, online stores and mobile apps for iOS and Android.',
    },
  },
  'service/ciberseguridad': {
    es: {
      title: 'Ciberseguridad y Protección de Datos | Symmetrical Code',
      description:
        'Auditorías de seguridad, protección de infraestructura crítica, hardening y cumplimiento de estándares de privacidad de datos.',
    },
    en: {
      title: 'Security, Infrastructure & Support | Symmetrical Code',
      description:
        'Security audits, hardening for existing software, cloud infrastructure and ongoing support after launch.',
    },
  },
  'service/diseno-ui-ux': {
    es: {
      title: 'Diseño UI/UX y Sistemas de Diseño | Symmetrical Code',
      description:
        'Interfaces intuitivas, sistemas de diseño escalables y experiencias de usuario centradas en la conversión y la usabilidad.',
    },
    en: {
      title: 'UI/UX Design & Design Systems | Symmetrical Code',
      description:
        'Intuitive interfaces, clickable prototypes before any code is written, and design systems that grow with your product.',
    },
  },
  'service/nube-aws': {
    es: {
      title: 'Implementaciones en la nube de AWS | Symmetrical Code',
      description:
        'Arquitectura, reportes, seguridad, desarrollo y despliegue de IA, automatizaciones y migraciones en Amazon Web Services con control de costos.',
    },
    en: {
      title: 'AWS Cloud Implementations | Symmetrical Code',
      description:
        'Architecture, reporting, security, AI, automation and migrations on Amazon Web Services, designed with cost control in mind.',
    },
  },
  privacy: {
    es: {
      title: 'Política de Privacidad | Symmetrical Code',
      description:
        'Política de privacidad y tratamiento de datos personales de Symmetrical Code.',
    },
    en: {
      title: 'Privacy Notice | Symmetrical Code',
      description:
        'What data Symmetrical Code processes, why, where it is stored and how you can exercise your rights.',
    },
  },
  terms: {
    es: {
      title: 'Términos y Condiciones de Servicio | Symmetrical Code',
      description:
        'Términos y condiciones de uso de los servicios y plataformas de Symmetrical Code.',
    },
    en: {
      title: 'Terms and Conditions | Symmetrical Code',
      description:
        'Terms and conditions for using the Symmetrical Code website and requesting its services.',
    },
  },
};

export const seoOf = (page: PageKey, lang: Lang): PageSeo => SEO[page][lang];
