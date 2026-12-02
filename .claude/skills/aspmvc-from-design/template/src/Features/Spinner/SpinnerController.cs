using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Spinner;

public sealed class SpinnerController : Controller
{
    [HttpGet("/spinner")]
    public IActionResult Index() => View();
}
