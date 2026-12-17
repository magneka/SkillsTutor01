import type { Component } from 'vue';
import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router';
import { ALL_PAGES } from './navigation';
// Pages are imported eagerly: their component CSS is bundled in a stable order (base → components → surfaces → app → theme).
import HomePage from './pages/Home/HomePage.vue';
import ColorsPage from './pages/Colors/ColorsPage.vue';
import TypographyPage from './pages/Typography/TypographyPage.vue';
import GridPage from './pages/Grid/GridPage.vue';
import ButtonsPage from './pages/Buttons/ButtonsPage.vue';
import TabsPage from './pages/Tabs/TabsPage.vue';
import FormsPage from './pages/Forms/FormsPage.vue';
import TablePage from './pages/Table/TablePage.vue';
import BoardPage from './pages/Board/BoardPage.vue';
import ModalsPage from './pages/Modals/ModalsPage.vue';
import SpinnerPage from './pages/Spinner/SpinnerPage.vue';
import PanelsPage from './pages/Panels/PanelsPage.vue';
import MediaPage from './pages/Media/MediaPage.vue';
import DashboardPage from './pages/Dashboard/DashboardPage.vue';
import HeaderFooterPage from './pages/HeaderFooter/HeaderFooterPage.vue';

export const PAGES: Record<string, Component> = {
  colors: ColorsPage, typography: TypographyPage, grid: GridPage, buttons: ButtonsPage, tabs: TabsPage, forms: FormsPage, table: TablePage, board: BoardPage,
  modals: ModalsPage, spinner: SpinnerPage, panels: PanelsPage, media: MediaPage, dashboard: DashboardPage, headerFooter: HeaderFooterPage,
};

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomePage },
  ...ALL_PAGES.map((p) => ({ path: p.path, name: p.key, component: PAGES[p.key] })),
  { path: '/:pathMatch(.*)*', component: HomePage },
];

export const makeRouter = (history: RouterHistory = createWebHistory(import.meta.env.BASE_URL)) => createRouter({
  history,
  routes,
  linkActiveClass: 'active',
  linkExactActiveClass: 'active',
  scrollBehavior: () => ({ top: 0 }),
});
