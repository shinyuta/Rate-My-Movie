const root = document.documentElement;

const save = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the choice still applies to this page.
  }
};

/* ---------- Colour and dark mode ---------- */

const skins = [...document.querySelectorAll('input[name="skin"]')];
const themeToggle = document.getElementById('theme-toggle');

const setTheme = (theme) => {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', theme === 'dark');
};

skins.forEach((skin) => {
  skin.checked = skin.value === root.dataset.skin;
  skin.addEventListener('change', () => {
    root.dataset.skin = skin.value;
    save('rmm-skin', skin.value);
  });
});

setTheme(root.dataset.theme);
themeToggle.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  save('rmm-theme', root.dataset.theme);
});

// Until someone picks a mode here, follow their device.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  let saved = null;
  try {
    saved = localStorage.getItem('rmm-theme');
  } catch {
    // Nothing saved, so keep following.
  }
  if (!saved) setTheme(e.matches ? 'dark' : 'light');
});

/* ---------- Menu on small screens ---------- */

const menu = document.getElementById('menu');
const menuButton = document.querySelector('.menuButton');
const menuIsOpen = () => menu.classList.contains('open');

const setMenu = (open) => {
  menuButton.setAttribute('aria-expanded', open);
  menuButton.firstElementChild.className = `icon icon--${open ? 'close' : 'menu'}`;
  menu.classList.toggle('open', open);
};

menuButton.addEventListener('click', () => setMenu(!menuIsOpen()));
document.addEventListener('pointerdown', (e) => {
  if (menuIsOpen() && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !menuIsOpen()) return;
  setMenu(false);
  menuButton.focus();
});
