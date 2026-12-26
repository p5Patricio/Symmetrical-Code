import { fireEvent, screen } from '@testing-library/dom';
import Navbar from '../components/layout/Navbar.astro';
import { startNavbar } from '../scripts/navbar';
import { render } from './render';

const start = async (props: object) => {
  const page = await render(Navbar, { lang: 'es', ...props });
  startNavbar(page.querySelector<HTMLElement>('[data-bar]')!, page.querySelector<HTMLElement>('.nav-sheet')!);
  return page;
};

describe('Navbar', () => {
  afterEach(() => localStorage.clear());

  it('links to the sections of the home page from any page', async () => {
    await start({ page: 'projects' });
    expect(screen.getByRole('link', { name: 'Servicios' })).toHaveAttribute('href', '/#services');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    event.preventDefault = vi.fn();
    screen.getByRole('link', { name: 'Servicios' }).dispatchEvent(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('glides to the section on the home page', async () => {
    const page = await start({ page: 'home' });
    const section = document.createElement('section');
    section.id = 'services';
    section.scrollIntoView = vi.fn();
    page.append(section);
    expect(fireEvent.click(screen.getByRole('link', { name: 'Servicios' }))).toBe(false);
    expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
  });

  it('leads to the same page in the other language and remembers the choice', async () => {
    await start({ page: 'service/nube-aws' });
    const link = screen.getByRole('link', { name: 'Cambiar idioma' });
    expect(link).toHaveAttribute('href', '/en/services/aws-cloud');
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link);
    expect(localStorage.getItem('sc-lang')).toBe('en');
  });

  it('opens the menu with the focus inside, and Escape closes it and gives the focus back', async () => {
    await start({ page: 'home' });
    const button = screen.getByRole('button', { name: 'Abrir menú' });
    fireEvent.click(button);
    const sheet = screen.getByRole('dialog');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAccessibleName('Cerrar menú');
    expect(sheet).toContainElement(document.activeElement as HTMLElement);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('says what the theme button does, also after pressing it', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    await start({ page: 'home' });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar a modo claro' }));
    expect(screen.getByRole('button', { name: 'Cambiar a modo oscuro' })).toBeInTheDocument();
  });
});
