using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Buttons;

public sealed class ButtonsController : Controller
{
    [HttpGet("/buttons")]
    public IActionResult Index() => View();
}
