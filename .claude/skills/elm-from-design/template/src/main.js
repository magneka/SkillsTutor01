// JS host for the Elm app: CSS (in cascade order), flags (design config + all texts) and the few ports Elm can't do itself.
// CSS order matters: design-system base first, component CSS, then surfaces, app and theme overrides last.
import './styles/global.css';
import './styles/layout.css';
import './Components/Header.css';
import './Components/Grid.css';
import './Components/Colors.css';
import './Components/Typography.css';
import './Components/Buttons.css';
import './Components/Panels.css';
import './Components/Tabs.css';
import './Components/Forms.css';
import './Components/Table.css';
import './Components/Board.css';
import './Components/Modal.css';
import './Components/Spinner.css';
import './Components/Media.css';
import './Components/Dashboard.css';
import './Components/Footer.css';
import './Components/Icon.css';
import './styles/surfaces.css';
import './styles/app.css';
import './styles/theme.css';
import config from './design.config.json';
import nb from './i18n/locales/nb.json';
import nn from './i18n/locales/nn.json';
import en from './i18n/locales/en.json';
import { Elm } from './Main.elm';

// Shared texts are the "common" namespace; every page folder adds its own (src/Pages/<Page>/{nb,nn,en}.json → "<page>").
const texts = { common: { nb, nn, en } };
for (const [file, mod] of Object.entries(import.meta.glob('./Pages/*/*.json', { eager: true, import: 'default' }))) {
  const [, folder, lang] = file.match(/\/Pages\/(\w+)\/(\w+)\.json$/);
  const ns = folder[0].toLowerCase() + folder.slice(1);
  (texts[ns] ??= {})[lang] = mod;
}

const app = Elm.Main.init({
  node: document.getElementById('app'),
  flags: { config, texts, year: new Date().getFullYear(), base: import.meta.env.BASE_URL },
});

const port = (name, fn) => app.ports?.[name]?.subscribe(fn);

// All colours, fonts and shapes are computed in Elm (Theme.elm) from design.config.json; JS only writes them to the page.
port('applyTheme', ({ vars, indicator, fontsUrl, title }) => {
  const root = document.documentElement;
  for (const [k, v] of vars) root.style.setProperty(k, v);
  document.body.dataset.indicator = indicator;
  let link = document.getElementById('ds-fonts');
  if (!link) { link = Object.assign(document.createElement('link'), { id: 'ds-fonts', rel: 'stylesheet' }); document.head.appendChild(link); }
  link.href = fontsUrl;
  document.title = title;
});
port('setLanguage', (lang) => { document.documentElement.lang = lang; });
port('copyText', (text) => { navigator.clipboard?.writeText(text).catch(() => {}); });
port('scrollIntoView', (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' })));
port('download', ({ url, name }) => { const a = Object.assign(document.createElement('a'), { href: url, download: name }); a.click(); });

// Native <dialog>: Elm renders data-open="true|false"; this keeps showModal()/close() in sync (focus trap, Esc, top layer).
const syncDialogs = () => {
  for (const d of document.querySelectorAll('dialog[data-open]')) {
    const want = d.dataset.open === 'true';
    if (want && !d.open) d.showModal(); else if (!want && d.open) d.close();
  }
};
new MutationObserver(syncDialogs).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-open'] });

// Firefox only starts a drag when the drag has data. The dual list and the board keep what is dragged in the Elm model.
document.addEventListener('dragstart', (e) => { if (e.target.closest?.('.dual-list, .board')) { e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; } }, true);
