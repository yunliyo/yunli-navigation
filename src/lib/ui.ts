const THEME_KEY = 'yunli-theme';

function syncThemeIcon() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.querySelectorAll<HTMLElement>('[data-theme-icon]').forEach((el) => {
    el.classList.toggle('hidden', el.dataset.themeIcon !== (dark ? 'sun' : 'moon'));
  });
}

function initTheme() {
  syncThemeIcon();
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    syncThemeIcon();
  });
}

function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const mask = document.getElementById('sidebar-mask');

  const setOpen = (open: boolean) => {
    sidebar?.classList.toggle('-translate-x-full', !open);
    if (mask) {
      mask.classList.toggle('opacity-0', !open);
      mask.classList.toggle('pointer-events-none', !open);
    }
  };

  document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
    setOpen(Boolean(sidebar?.classList.contains('-translate-x-full')));
  });

  mask?.addEventListener('click', () => setOpen(false));

  sidebar?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 1023px)').matches) setOpen(false);
    });
  });
}

function initFloating() {
  document.getElementById('scroll-top')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('quick-search')?.addEventListener('click', () => {
    const input = document.getElementById('search-input') as HTMLInputElement | null;
    if (!input) {
      window.location.href = '/';
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    input.focus();
    input.select();
  });
}

export function initUI() {
  initTheme();
  initSidebar();
  initFloating();
}