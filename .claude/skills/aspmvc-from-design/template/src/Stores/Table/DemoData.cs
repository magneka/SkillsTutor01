namespace DesignSystem.Stores.Table;

/// <summary>One demo row. Names and cities show locale-sensitive sorting (Æ Ø Å, Aa), salaries decimals, started dates.</summary>
public sealed record PersonRow(int Id, string Name, string City, string Department, decimal Salary, DateOnly Started, bool Active);

/// <summary>Deterministic demo data: the same seed gives the same rows as the SPA templates.</summary>
public static class DemoData
{
    private static readonly string[] First = ["Åse", "Øystein", "Ærlend", "Anders", "Aase", "Zara", "Bjørn", "Kåre", "Ola", "Kari", "Émile", "Ingrid", "Søren", "Nils", "Aud", "Ådne", "Yngve", "Ørjan", "Mari", "Leif"];
    private static readonly string[] Last = ["Ødegård", "Ås", "Aasen", "Æsøy", "Andersen", "Zahl", "Berg", "Dahl", "Haugen", "Hansen", "Østby", "Larsen", "Ørsta", "Ågotnes", "Olsen", "Våge", "Nordmann", "Brøndbo", "Lie", "Aamodt"];
    private static readonly string[] City = ["Ålesund", "Tromsø", "Bærum", "Bodø", "Oslo", "Ørsta", "Arendal", "Zürich", "Øvre Eiker", "Bergen", "Ås", "Aalborg", "Stavanger", "Trondheim", "Åndalsnes"];
    public static readonly IReadOnlyList<string> Departments = ["Utvikling", "Design", "Salg", "Økonomi", "Ledelse", "Kundeservice"];

    public static List<PersonRow> Generate(int count, long seed = 42)
    {
        var s = seed;
        double Rnd() { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296.0; }
        T Pick<T>(IReadOnlyList<T> a) => a[(int)Math.Floor(Rnd() * a.Count)];
        var start = new DateTime(2012, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var span = (new DateTime(2025, 12, 31, 0, 0, 0, DateTimeKind.Utc) - start).TotalMilliseconds;
        var rows = new List<PersonRow>(count);
        for (var i = 0; i < count; i++)
        {
            var name = $"{Pick(First)} {Pick(Last)}";
            var city = Pick(City);
            var dept = Pick(Departments);
            var salary = Math.Round((decimal)((420000 + Rnd() * 980000) * 100), MidpointRounding.AwayFromZero) / 100;
            var started = DateOnly.FromDateTime(start.AddMilliseconds(Math.Floor(Rnd() * span)));
            rows.Add(new PersonRow(i + 1, name, city, dept, salary, started, Rnd() > 0.2));
        }
        return rows;
    }
}
