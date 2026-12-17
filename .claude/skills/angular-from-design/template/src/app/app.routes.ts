import { Routes } from '@angular/router';
import { HomePage } from './pages/home/home-page';

/** One lazy-loaded route per component family (paths and menu groups: navigation.ts). */
export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'colors', loadComponent: () => import('./pages/colors/colors-page').then((m) => m.ColorsPage) },
  { path: 'typography', loadComponent: () => import('./pages/typography/typography-page').then((m) => m.TypographyPage) },
  { path: 'grid', loadComponent: () => import('./pages/grid/grid-page').then((m) => m.GridPage) },
  { path: 'buttons', loadComponent: () => import('./pages/buttons/buttons-page').then((m) => m.ButtonsPage) },
  { path: 'tabs', loadComponent: () => import('./pages/tabs/tabs-page').then((m) => m.TabsPage) },
  { path: 'forms', loadComponent: () => import('./pages/forms/forms-page').then((m) => m.FormsPage) },
  { path: 'table', loadComponent: () => import('./pages/table/table-page').then((m) => m.TablePage) },
  { path: 'board', loadComponent: () => import('./pages/board/board-page').then((m) => m.BoardPage) },
  { path: 'modals', loadComponent: () => import('./pages/modals/modals-page').then((m) => m.ModalsPage) },
  { path: 'spinner', loadComponent: () => import('./pages/spinner/spinner-page').then((m) => m.SpinnerPage) },
  { path: 'panels', loadComponent: () => import('./pages/panels/panels-page').then((m) => m.PanelsPage) },
  { path: 'media', loadComponent: () => import('./pages/media/media-page').then((m) => m.MediaPage) },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard-page').then((m) => m.DashboardPage) },
  { path: 'header-footer', loadComponent: () => import('./pages/header-footer/header-footer-page').then((m) => m.HeaderFooterPage) },
  { path: '**', redirectTo: '' },
];
