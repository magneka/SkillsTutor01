using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Tabs;

public sealed class TabsController : Controller
{
    [HttpGet("/tabs")]
    public IActionResult Index() => View();
}
