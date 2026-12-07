import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="app">
      <header>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/customers">Customers</NavLink>
        <NavLink to="/orders">Orders</NavLink>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
