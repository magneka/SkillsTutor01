using System.Text.Json;
using System.Text.Json.Serialization;

namespace DesignSystem.Config;

/// <summary>
/// The one place to change colours, fonts, shape, menu labels, table page sizes and languages: <c>design.config.json</c>.
/// Written by scaffold.mjs from the design system; read once at startup.
/// </summary>
public sealed record DesignConfig
{
    public required BrandInfo Brand { get; init; }
    public required Dictionary<string, string> Colors { get; init; }
    public required FontInfo Fonts { get; init; }
    public required ShapeInfo Shape { get; init; }
    public HeaderInfo Header { get; init; } = new();
    public List<NavItem> Nav { get; init; } = [];
    public List<SurfaceInfo> Surfaces { get; init; } = [];
    public Dictionary<string, string> Sources { get; init; } = [];
    public TableInfo Table { get; init; } = new();
    public I18nInfo I18n { get; init; } = new();
    public Dictionary<string, string> Vars { get; init; } = [];

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { ReadCommentHandling = JsonCommentHandling.Skip, AllowTrailingCommas = true };

    public static DesignConfig Load(string contentRoot) => Parse(File.ReadAllText(Path.Combine(contentRoot, "design.config.json")));

    public static DesignConfig Parse(string json) => JsonSerializer.Deserialize<DesignConfig>(json, Json) ?? throw new InvalidOperationException("design.config.json is empty");

    /// <summary>A colour from <c>colors</c>, or grey when missing.</summary>
    public string Color(string name) => Colors.TryGetValue(name, out var c) && !string.IsNullOrWhiteSpace(c) ? c : "#888888";
}

public sealed record BrandInfo
{
    public string Name { get; init; } = "Brand";
    public string Slug { get; init; } = "brand";
    public string Tagline { get; init; } = "";
    public string? Source { get; init; }
    public string? Logo { get; init; }
    public string? LogoFooter { get; init; }
    public bool FooterLogoOnDark { get; init; }
}

public sealed record FontInfo
{
    public string Body { get; init; } = "Inter";
    public string Heading { get; init; } = "Inter";
    public string Nav { get; init; } = "Inter";
    public string Mono { get; init; } = "JetBrains Mono";
    public string? Accent { get; init; }
    public int BodyWeight { get; init; } = 400;
    public int HeadingWeight { get; init; } = 700;
    public string Note { get; init; } = "";
    public Dictionary<string, List<int>> Weights { get; init; } = [];
}

public sealed record ShapeInfo
{
    public string Radius { get; init; } = "8px";
    public string RadiusLg { get; init; } = "12px";
    public string BtnRadius { get; init; } = "6px";
    public string InputRadius { get; init; } = "6px";
}

public sealed record HeaderInfo
{
    /// <summary>bar | underline | pill | box | none</summary>
    public string Indicator { get; init; } = "bar";
}

public sealed record NavItem
{
    public string Label { get; init; } = "";
    public List<string>? Children { get; init; }
}

public sealed record SurfaceInfo
{
    /// <summary>band | card</summary>
    public string Kind { get; init; } = "card";
    public string? Label { get; init; }
    public string ClassName { get; init; } = "";
    public string Bg { get; init; } = "";
    public string Fg { get; init; } = "";
}

public sealed record TableInfo
{
    public List<int> PageSizes { get; init; } = [10, 50, 100];
    public int DefaultPageSize { get; init; } = 10;
    public int DemoRows { get; init; } = 10000;
}

public sealed record I18nInfo
{
    public string DefaultLanguage { get; init; } = "nb";
    public List<string> Languages { get; init; } = ["nb", "nn", "en"];

    [JsonIgnore]
    public static readonly IReadOnlyDictionary<string, string> Locales = new Dictionary<string, string> { ["nb"] = "nb-NO", ["nn"] = "nn-NO", ["en"] = "en-GB" };
}
