// Deterministic demo data that shows locale-sensitive sorting (Æ Ø Å, Aa), decimals and dates.
export interface PersonRow {
  id: number;
  name: string;
  city: string;
  department: string;
  salary: number;
  started: string; // ISO date
  active: boolean;
}

const FIRST = ['Åse', 'Øystein', 'Ærlend', 'Anders', 'Aase', 'Zara', 'Bjørn', 'Kåre', 'Ola', 'Kari', 'Émile', 'Ingrid', 'Søren', 'Nils', 'Aud', 'Ådne', 'Yngve', 'Ørjan', 'Mari', 'Leif'];
const LAST = ['Ødegård', 'Ås', 'Aasen', 'Æsøy', 'Andersen', 'Zahl', 'Berg', 'Dahl', 'Haugen', 'Hansen', 'Østby', 'Larsen', 'Ørsta', 'Ågotnes', 'Olsen', 'Våge', 'Nordmann', 'Brøndbo', 'Lie', 'Aamodt'];
const CITY = ['Ålesund', 'Tromsø', 'Bærum', 'Bodø', 'Oslo', 'Ørsta', 'Arendal', 'Zürich', 'Øvre Eiker', 'Bergen', 'Ås', 'Aalborg', 'Stavanger', 'Trondheim', 'Åndalsnes'];
export const DEPARTMENTS = ['Utvikling', 'Design', 'Salg', 'Økonomi', 'Ledelse', 'Kundeservice'];

export function generateRows(count: number, seed = 42): PersonRow[] {
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const start = Date.UTC(2012, 0, 1), span = Date.UTC(2025, 11, 31) - start;
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    city: pick(CITY),
    department: pick(DEPARTMENTS),
    salary: Math.round((420000 + rnd() * 980000) * 100) / 100,
    started: new Date(start + Math.floor(rnd() * span)).toISOString().slice(0, 10),
    active: rnd() > 0.2,
  }));
}
