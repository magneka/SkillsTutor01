using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Panels;

public sealed class PanelsController : Controller
{
    [HttpGet("/panels")]
    public IActionResult Index() => View();
}
