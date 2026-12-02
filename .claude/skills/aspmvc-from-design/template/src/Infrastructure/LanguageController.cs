using DesignSystem.Config;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Infrastructure;

/// <summary>Stores the chosen language in the "ds-lang" cookie and goes back to the page.</summary>
public sealed class LanguageController(DesignConfig config) : Controller
{
    [HttpPost("/language"), IgnoreAntiforgeryToken]
    public IActionResult Set([FromForm] string lang, [FromForm] string? returnUrl)
    {
        if (config.I18n.Languages.Contains(lang))
        {
            var culture = new RequestCulture(I18nInfo.Locales[lang]);
            Response.Cookies.Append(LanguageCookie.Name, CookieRequestCultureProvider.MakeCookieValue(culture),
                new CookieOptions { Expires = DateTimeOffset.UtcNow.AddYears(1), IsEssential = true, SameSite = SameSiteMode.Lax, Path = "/" });
        }
        return LocalRedirect(Url.IsLocalUrl(returnUrl) ? returnUrl! : "~/");
    }
}
