import { Link, Outlet } from 'react-router-dom';

export default function RootLayout() {
  return (
    <>
      <nav>
        <Link to="/customers">Customers</Link> · <Link to="/orders">Orders</Link> ·{' '}
        <Link to="/reports">Reports</Link>
      </nav>
      <Outlet />
    </>
  );
}
