import type { Component } from 'svelte';
import { ALL_PAGES } from './navigation';
import HomePage from './pages/Home/HomePage.svelte';
import ColorsPage from './pages/Colors/ColorsPage.svelte';
import TypographyPage from './pages/Typography/TypographyPage.svelte';
import GridPage from './pages/Grid/GridPage.svelte';
import ButtonsPage from './pages/Buttons/ButtonsPage.svelte';
import TabsPage from './pages/Tabs/TabsPage.svelte';
import FormsPage from './pages/Forms/FormsPage.svelte';
import TablePage from './pages/Table/TablePage.svelte';
import BoardPage from './pages/Board/BoardPage.svelte';
import ModalsPage from './pages/Modals/ModalsPage.svelte';
import SpinnerPage from './pages/Spinner/SpinnerPage.svelte';
import PanelsPage from './pages/Panels/PanelsPage.svelte';
import MediaPage from './pages/Media/MediaPage.svelte';
import DashboardPage from './pages/Dashboard/DashboardPage.svelte';
import HeaderFooterPage from './pages/HeaderFooter/HeaderFooterPage.svelte';

/** Page component per navigation key (see navigation.ts). */
export const PAGES: Record<string, Component> = {
  colors: ColorsPage, typography: TypographyPage, grid: GridPage, buttons: ButtonsPage, tabs: TabsPage, forms: FormsPage, table: TablePage, board: BoardPage,
  modals: ModalsPage, spinner: SpinnerPage, panels: PanelsPage, media: MediaPage, dashboard: DashboardPage, headerFooter: HeaderFooterPage,
};

/** path → page; unknown paths show the home page. */
export const ROUTES: Record<string, Component> = { '/': HomePage, ...Object.fromEntries(ALL_PAGES.map((p) => [p.path, PAGES[p.key]])) };
export const pageFor = (path: string): Component => ROUTES[path.replace(/\/$/, '') || '/'] ?? HomePage;
