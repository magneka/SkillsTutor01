using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Home;

public sealed class HomeController : Controller
{
    [HttpGet("/")]
    public IActionResult Index() => View();

    /// <summary>Unknown paths show the home page, like the SPA templates.</summary>
    [HttpGet("{*path:nonfile}", Order = int.MaxValue)]
    public IActionResult Fallback() => View(nameof(Index));

    [Route("/error")]
    public IActionResult Error() => Problem();
}
