import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <section>
      <h1>Shop dashboard</h1>
      <p>
        Go to <Link to="/customers">customers</Link> or <Link to="/orders">orders</Link>.
      </p>
    </section>
  );
}
