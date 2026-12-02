using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.HeaderFooter;

public sealed class HeaderFooterController : Controller
{
    [HttpGet("/header-footer")]
    public IActionResult Index() => View();
}
