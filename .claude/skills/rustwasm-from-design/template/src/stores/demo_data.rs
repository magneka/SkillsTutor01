//! Deterministic demo data that shows locale-sensitive sorting (Æ Ø Å, Aa), decimals and dates.

#[derive(Clone, PartialEq, Debug)]
pub struct PersonRow {
    pub id: u32,
    pub name: String,
    pub city: String,
    pub department: String,
    pub salary: f64,
    /// ISO date
    pub started: String,
    pub active: bool,
}

const FIRST: [&str; 20] =
    ["Åse", "Øystein", "Ærlend", "Anders", "Aase", "Zara", "Bjørn", "Kåre", "Ola", "Kari", "Émile", "Ingrid", "Søren", "Nils", "Aud", "Ådne", "Yngve", "Ørjan", "Mari", "Leif"];
const LAST: [&str; 20] = [
    "Ødegård",
    "Ås",
    "Aasen",
    "Æsøy",
    "Andersen",
    "Zahl",
    "Berg",
    "Dahl",
    "Haugen",
    "Hansen",
    "Østby",
    "Larsen",
    "Ørsta",
    "Ågotnes",
    "Olsen",
    "Våge",
    "Nordmann",
    "Brøndbo",
    "Lie",
    "Aamodt",
];
const CITY: [&str; 15] =
    ["Ålesund", "Tromsø", "Bærum", "Bodø", "Oslo", "Ørsta", "Arendal", "Zürich", "Øvre Eiker", "Bergen", "Ås", "Aalborg", "Stavanger", "Trondheim", "Åndalsnes"];
pub const DEPARTMENTS: [&str; 6] = ["Utvikling", "Design", "Salg", "Økonomi", "Ledelse", "Kundeservice"];

/// Days since 1970-01-01 → (year, month, day).
fn civil(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (yoe + era * 400 + i64::from(m <= 2), m, d)
}

pub fn generate_rows(count: usize, seed: u64) -> Vec<PersonRow> {
    let mut s = seed;
    let mut rnd = move || {
        s = (s * 1_664_525 + 1_013_904_223) % 4_294_967_296;
        s as f64 / 4_294_967_296.0
    };
    const DAY: f64 = 86_400_000.0;
    let start = 15_340.0 * DAY; // 2012-01-01
    let span = 20_453.0 * DAY - start; // 2025-12-31
    (0..count)
        .map(|i| {
            let first = FIRST[(rnd() * 20.0) as usize];
            let last = LAST[(rnd() * 20.0) as usize];
            let city = CITY[(rnd() * 15.0) as usize];
            let department = DEPARTMENTS[(rnd() * 6.0) as usize];
            let salary = ((420_000.0 + rnd() * 980_000.0) * 100.0).round() / 100.0;
            let (y, m, d) = civil(((start + (rnd() * span).floor()) / DAY).floor() as i64);
            PersonRow {
                id: i as u32 + 1,
                name: format!("{first} {last}"),
                city: city.into(),
                department: department.into(),
                salary,
                started: format!("{y:04}-{m:02}-{d:02}"),
                active: rnd() > 0.2,
            }
        })
        .collect()
}
