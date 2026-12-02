using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Media;

public sealed record MediaCardInfo(string TitleKey, string CaptionKey, string? Ratio, string Variant, IReadOnlyDictionary<string, string> Span);

public sealed class MediaController : Controller
{
    public static readonly IReadOnlyList<MediaCardInfo> Cards =
    [
        new("feature", "featureC", "16/9", "default", new Dictionary<string, string> { ["xs"] = "12", ["lg"] = "8" }),
        new("portrait", "portraitC", "4/5", "default", new Dictionary<string, string> { ["xs"] = "12", ["sm"] = "6", ["lg"] = "4" }),
        new("standard", "standardC", null, "default", new Dictionary<string, string> { ["xs"] = "12", ["sm"] = "6", ["lg"] = "4" }),
        new("framed", "framedC", null, "framed", new Dictionary<string, string> { ["xs"] = "12", ["sm"] = "6", ["lg"] = "4" }),
        new("overlay", "overlayC", null, "overlay", new Dictionary<string, string> { ["xs"] = "12", ["sm"] = "6", ["lg"] = "4" }),
        new("square", "small", "1", "rounded", new Dictionary<string, string> { ["xs"] = "6", ["lg"] = "3" }),
        new("thumb", "small", "1", "default", new Dictionary<string, string> { ["xs"] = "6", ["lg"] = "3" }),
    ];

    [HttpGet("/media")]
    public IActionResult Index() => View();
}
