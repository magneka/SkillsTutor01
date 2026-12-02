using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Typography;

public sealed class TypographyController : Controller
{
    [HttpGet("/typography")]
    public IActionResult Index() => View();
}
