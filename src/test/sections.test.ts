import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import brandSvg from '../../brand/logo-mark.svg?raw';
import servedSvg from '../../public/favicon.svg?raw';
import ChatWidget from '../components/chat/ChatWidget.astro';
import Footer from '../components/layout/Footer.astro';
import HeroSection from '../components/sections/HeroSection.astro';
import ProjectWorkflow from '../components/sections/ProjectWorkflow.astro';
import { copyOf } from '../i18n';
import { startChatWidget } from '../scripts/chatWidget';
import { startCopyButton } from '../scripts/copyEmail';
import { render } from './render';

describe('Footer', () => {
  it('shows the logo, the contact details and the call to action', async () => {
    await render(Footer, { lang: 'es', page: 'home' });
    expect(screen.getByRole('img', { name: 'Symmetrical Code' })).toHaveAttribute('src', '/logo-mark-3d.webp');
    expect(screen.getByRole('link', { name: 'contacto@symmetricalcode.com' })).toHaveAttribute(
      'href',
      'mailto:contacto@symmetricalcode.com',
    );
    const cta = screen.getByRole('link', { name: copyOf('es').footer.cta });
    expect(cta).toHaveAttribute('href', 'https://wa.me/524737374224');
    expect(cta).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['Instagram', 'https://www.instagram.com/symmetrical.code'],
    ['LinkedIn', 'https://www.linkedin.com/company/symmetrical-code'],
    ['Facebook', 'https://www.facebook.com/profile.php?id=61591503452553'],
    ['WhatsApp', 'https://wa.me/524737374224'],
  ])('links to %s in a new tab with a self-hosted icon', async (name, href) => {
    await render(Footer, { lang: 'es' });
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('img')?.getAttribute('src')).toMatch(/^\/icons\/social\/.+\.svg$/);
  });

  it('copies the e-mail and announces it', async () => {
    const page = await render(Footer, { lang: 'en' });
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    const status = page.querySelector<HTMLElement>('[data-copy-status]')!;
    startCopyButton(screen.getByRole('button', { name: 'Copy email' }) as HTMLButtonElement, status);
    expect(status).toBeEmptyDOMElement();
    await user.click(screen.getByRole('button', { name: 'Copy email' }));
    expect(writeText).toHaveBeenCalledWith('contacto@symmetricalcode.com');
    await vi.waitFor(() => expect(status).toHaveTextContent('Email copied'));
  });

  it('marks the current legal page', async () => {
    await render(Footer, { lang: 'en', page: 'terms' });
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Privacy' })).not.toHaveAttribute('aria-current');
  });
});

describe('ChatWidget', () => {
  const start = async () => {
    const page = await render(ChatWidget, { lang: 'es' });
    const widget = page.querySelector<HTMLElement>('[data-chat]')!;
    startChatWidget(widget);
    return widget;
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('is a WhatsApp link whose hint shows after a moment', async () => {
    const widget = await start();
    expect(widget.querySelector('a')).toHaveAttribute('href', 'https://wa.me/524737374224');
    expect(widget.querySelector('a')).toHaveAccessibleName(copyOf('es').contact.whatsapp_aria);
    expect(widget.dataset.open).not.toBe('true');
    vi.advanceTimersByTime(2000);
    expect(widget.dataset.open).toBe('true');
  });

  it('keeps the hint closed for the rest of the visit once dismissed', async () => {
    const widget = await start();
    vi.advanceTimersByTime(2000);
    widget.querySelector('button')!.click();
    expect(widget.dataset.open).toBe('false');
    const again = await start();
    vi.advanceTimersByTime(5000);
    expect(again.dataset.open).not.toBe('true');
  });
});

it('shows the brand SVG in the hero, not a bitmap', async () => {
  const page = await render(HeroSection, { lang: 'es' });
  expect(page.querySelector('.hero__mark')).toHaveAttribute('src', '/favicon.svg');
  expect(servedSvg).toBe(brandSvg);
});

it('shows the four phases of the process in order', async () => {
  const { team } = copyOf('es');
  const page = await render(ProjectWorkflow, { lang: 'es' });
  const steps = page.querySelectorAll('ol > li');
  expect(steps).toHaveLength(4);
  steps.forEach((step, i) => {
    expect(step).toHaveTextContent(`Fase 0${i + 1}`);
    expect(step).toHaveTextContent(team.workflow_steps[i].title);
    expect(step).toHaveTextContent(team.workflow_steps[i].touchpoint);
    for (const item of team.workflow_steps[i].deliverables) expect(step).toHaveTextContent(item);
  });
});
