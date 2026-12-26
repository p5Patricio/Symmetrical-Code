import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProjectsPage from '../pages/ProjectsPage';

// Mock de i18next GLOBAL para todos los componentes
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      // Manejar retornos de objetos para .map()
      if (key === 'services.items') return [];
      if (key === 'projects.items') return [];
      return key;
    },
    i18n: { language: 'es', changeLanguage: vi.fn() }
  }),
}));

// Mock de los datos de proyectos
vi.mock('../data/projects', () => ({
  projects: [
    { 
      title: 'Test Proj', titleEs: 'Test Proj', summaryEs: 'Desc', descriptionEs: 'Desc', category: 'web',
      tags: ['React'], ogImageUrl: '', galleryImages: [] 
    }
  ],
  techIconMap: {
    React: 'https://test-icon.svg'
  }
}));

describe('Navegación y Enrutamiento', () => {
  it('debe renderizar la ProjectsPage en la ruta /proyectos', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/proyectos']}>
          <Routes>
            <Route path="/proyectos" element={<ProjectsPage />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    );
    // Verificamos que aparezca el título de la galería
    expect(screen.getByText('projects.page_line_in')).toBeInTheDocument();
  });
});
