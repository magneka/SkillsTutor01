'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type CustomerHit = { id: number; name: string; email: string };

export default function CustomerSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CustomerHit[]>([]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/customers/search?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((data: CustomerHit[]) => setResults(data))
        .catch((err) => {
          if (err.name !== 'AbortError') console.error(err);
        });
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div>
      <input
        type="search"
        placeholder="Search customers…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul>
        {results.map((c) => (
          <li key={c.id}>
            <Link href={`/customers/${c.id}`}>{c.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
