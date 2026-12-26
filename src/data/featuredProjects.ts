/** Projects on the landing stage. `title` matches `projects.ts`; images are real screenshots. */
export interface FeaturedProject {
  title: string;
  image: string;
}

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    title: 'Eventos SMA',
    image: '/proyectos/Mario/EventosSMA/eventos1.webp',
  },
  {
    title: 'Trámites Burócratas MX',
    image: '/proyectos/Mario/Tramites/tramites5.webp',
  },
  {
    title: 'TravelApp',
    image: '/proyectos/Lalo/TravelApp/img1.webp',
  },
  {
    title: 'ERP Enlaces Terrestres Nacionales (ETN)',
    image: '/proyectos/Mario/ERP-ETN/reporte.webp',
  },
  {
    title: 'Fitodex',
    image: '/proyectos/Mario/Fitodex/inicio.webp',
  },
];
