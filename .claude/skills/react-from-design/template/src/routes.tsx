import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import App from './App';
import { ALL_PAGES } from './navigation';
import HomePage from './pages/Home/HomePage';
import ColorsPage from './pages/Colors/ColorsPage';
import TypographyPage from './pages/Typography/TypographyPage';
import GridPage from './pages/Grid/GridPage';
import ButtonsPage from './pages/Buttons/ButtonsPage';
import TabsPage from './pages/Tabs/TabsPage';
import FormsPage from './pages/Forms/FormsPage';
import TablePage from './pages/Table/TablePage';
import BoardPage from './pages/Board/BoardPage';
import ModalsPage from './pages/Modals/ModalsPage';
import SpinnerPage from './pages/Spinner/SpinnerPage';
import PanelsPage from './pages/Panels/PanelsPage';
import MediaPage from './pages/Media/MediaPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import HeaderFooterPage from './pages/HeaderFooter/HeaderFooterPage';

export const PAGES: Record<string, ComponentType> = {
  colors: ColorsPage, typography: TypographyPage, grid: GridPage, buttons: ButtonsPage, tabs: TabsPage, forms: FormsPage, table: TablePage, board: BoardPage,
  modals: ModalsPage, spinner: SpinnerPage, panels: PanelsPage, media: MediaPage, dashboard: DashboardPage, headerFooter: HeaderFooterPage,
};

export const routes: RouteObject[] = [{
  path: '/',
  element: <App />,
  children: [
    { index: true, element: <HomePage /> },
    ...ALL_PAGES.map((p) => { const Page = PAGES[p.key]; return { path: p.path.slice(1), element: <Page /> }; }),
    { path: '*', element: <HomePage /> },
  ],
}];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/',
  future: { v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_skipActionErrorRevalidation: true },
});
