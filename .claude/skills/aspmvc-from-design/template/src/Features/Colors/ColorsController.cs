using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Colors;

public sealed class ColorsController : Controller
{
    [HttpGet("/colors")]
    public IActionResult Index() => View();
}
