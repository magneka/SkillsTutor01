// Progressive enhancement for the server-rendered pages. Vanilla JS modules, no dependencies.
// Every component family has its own module in ./components; each exports init(root).
import * as toast from './components/toast.js';
import * as header from './components/header.js';
import * as buttons from './components/buttons.js';
import * as panels from './components/panels.js';
import * as spinner from './components/spinner.js';
import * as tabs from './components/tabs.js';
import * as modal from './components/modal.js';
import * as forms from './components/forms.js';
import * as dualList from './components/dual-list.js';
import * as table from './components/table.js';
import * as board from './components/board.js';
import * as media from './components/media.js';

const modules = [toast, header, buttons, panels, spinner, tabs, modal, dualList, forms, table, board, media];
const start = () => modules.forEach((m) => m.init(document));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
