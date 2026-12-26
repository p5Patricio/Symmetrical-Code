import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HeroSection from './components/sections/HeroSection';
import ServicesSection from './components/sections/ServicesSection';
import ProjectsSection from './components/sections/ProjectsSection';
import ProjectWorkflow from './components/sections/ProjectWorkflow';
import TeamSection from './components/sections/TeamSection';
import ClosingSection from './components/sections/ClosingSection';
import './components/sections/landing.css';
import ProjectsPage from './pages/ProjectsPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import LegalPage from './pages/LegalPage';
import ChatWidget from './components/chat/ChatWidget';
import ScrollToTop from './components/layout/ScrollToTop';
import SmoothScroll from './components/layout/SmoothScroll';
import { ThemeProvider } from './context/ThemeContext';
import { applyPreferredLanguage } from './i18n';

function AppContent() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;

  // Prerendered HTML is Spanish; switch to the visitor's language right after hydration.
  // A passive effect on purpose: it runs after every child's useTranslation has
  // subscribed to 'languageChanged' (a layout effect would fire before that and be missed).
  useEffect(() => {
    applyPreferredLanguage();
  }, []);
  return (
    <>
      {/* No className here: ThemeContext owns the theme class on <html>, and a
          Helmet-managed class attribute would wipe the classes Lenis adds. */}
      <Helmet>
        <html lang={currentLang} />
      </Helmet>

      <SmoothScroll />
      <ScrollToTop />
      <div className="relative z-10 min-h-screen bg-transparent">
        <Routes>
          <Route path="/" element={
            <>
              <a href="#main" className="skip-link">{t('a11y.skip')}</a>
              <Navbar />
              <main id="main" tabIndex={-1}>
                <HeroSection />
                <ServicesSection />
                <ProjectsSection />
                <ProjectWorkflow />
                <TeamSection />
                <ClosingSection />
              </main>
              <Footer />
            </>
          } />
          <Route path="/proyectos" element={<ProjectsPage />} />
          <Route path="/servicios/:slug" element={<ServiceDetailPage />} />
          <Route path="/privacidad" element={<LegalPage doc="privacy" />} />
          <Route path="/terminos" element={<LegalPage doc="terms" />} />
        </Routes>
        <ChatWidget />
      </div>
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;