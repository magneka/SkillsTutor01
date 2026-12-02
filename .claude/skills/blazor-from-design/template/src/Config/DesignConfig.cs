using System.Text.Json;
using System.Text.Json.Serialization;

namespace DesignSystem.Config;

/// <summary>
/// The one place to change colours, fonts, shape, menu labels, table page sizes and languages: <c>src/design.config.json</c>.
/// Written by scaffold.mjs from the design system and compiled into the app as an embedded resource.
/// </summary>
public sealed record DesignConfig
{
    public required BrandInfo Brand { get; set; }
    public required Dictionary<string, string> Colors { get; set; }
    public required FontInfo Fonts { get; set; }
    public required ShapeInfo Shape { get; set; }
    public HeaderInfo Header { get; set; } = new();
    public List<NavItem> Nav { get; set; } = [];
    public List<SurfaceInfo> Surfaces { get; set; } = [];
    public Dictionary<string, string> Sources { get; set; } = [];
    public TableInfo Table { get; set; } = new();
    public I18nInfo I18n { get; set; } = new();
    public Dictionary<string, string> Vars { get; set; } = [];

    /// <summary>The app's config (embedded <c>design.config.json</c>).</summary>
    public static DesignConfig Load()
    {
        using var s = typeof(DesignConfig).Assembly.GetManifestResourceStream("design.config.json")
            ?? throw new InvalidOperationException("design.config.json is not embedded");
        return JsonSerializer.Deserialize(s, ConfigJson.Default.DesignConfig) ?? throw new InvalidOperationException("design.config.json is empty");
    }

    public static DesignConfig Parse(string json) =>
        JsonSerializer.Deserialize(json, ConfigJson.Default.DesignConfig) ?? throw new InvalidOperationException("config is empty");

    /// <summary>A colour from <c>colors</c>, or grey when missing.</summary>
    public string Color(string name) => Colors.TryGetValue(name, out var c) && !string.IsNullOrWhiteSpace(c) ? c : "#888888";
}

public sealed record BrandInfo
{
    public string Name { get; set; } = "Brand";
    public string Slug { get; set; } = "brand";
    public string Tagline { get; set; } = "";
    public string? Source { get; set; }
    public string? Logo { get; set; }
    public string? LogoFooter { get; set; }
    public bool FooterLogoOnDark { get; set; }
}

public sealed record FontInfo
{
    public string Body { get; set; } = "Inter";
    public string Heading { get; set; } = "Inter";
    public string Nav { get; set; } = "Inter";
    public string Mono { get; set; } = "JetBrains Mono";
    public string? Accent { get; set; }
    public int BodyWeight { get; set; } = 400;
    public int HeadingWeight { get; set; } = 700;
    public string Note { get; set; } = "";
    public Dictionary<string, List<int>> Weights { get; set; } = [];
}

public sealed record ShapeInfo
{
    public string Radius { get; set; } = "8px";
    public string RadiusLg { get; set; } = "12px";
    public string BtnRadius { get; set; } = "6px";
    public string InputRadius { get; set; } = "6px";
}

public sealed record HeaderInfo
{
    /// <summary>bar | underline | pill | box | none</summary>
    public string Indicator { get; set; } = "bar";
}

public sealed record NavItem
{
    public string Label { get; set; } = "";
    public List<string>? Children { get; set; }
}

public sealed record SurfaceInfo
{
    /// <summary>band | card</summary>
    public string Kind { get; set; } = "card";
    public string? Label { get; set; }
    public string ClassName { get; set; } = "";
    public string Bg { get; set; } = "";
    public string Fg { get; set; } = "";
}

public sealed record TableInfo
{
    public List<int> PageSizes { get; set; } = [10, 50, 100];
    public int DefaultPageSize { get; set; } = 10;
    public int DemoRows { get; set; } = 10000;
}

public sealed record I18nInfo
{
    public string DefaultLanguage { get; set; } = "nb";
    public List<string> Languages { get; set; } = ["nb", "nn", "en"];

    [JsonIgnore]
    public static readonly IReadOnlyDictionary<string, string> Locales = new Dictionary<string, string> { ["nb"] = "nb-NO", ["nn"] = "nn-NO", ["en"] = "en-GB" };
}

/// <summary>Source-generated (trim-safe) JSON reading of the config.</summary>
[JsonSourceGenerationOptions(JsonSerializerDefaults.Web, ReadCommentHandling = JsonCommentHandling.Skip, AllowTrailingCommas = true)]
[JsonSerializable(typeof(DesignConfig))]
internal sealed partial class ConfigJson : JsonSerializerContext;
