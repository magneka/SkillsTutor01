import Link from 'next/link';

export default function HomePage() {
  return (
    <section>
      <h1>Welcome to the shop back office</h1>
      <p>
        Start with the <Link href="/orders">order list</Link> or look up a{' '}
        <Link href="/customers">customer</Link>.
      </p>
    </section>
  );
}
