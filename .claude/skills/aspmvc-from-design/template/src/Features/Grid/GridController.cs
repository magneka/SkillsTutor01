using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Grid;

public sealed class GridController : Controller
{
    [HttpGet("/grid")]
    public IActionResult Index() => View();
}
