using DesignSystem.I18n;
using DesignSystem.Infrastructure;
using DesignSystem.Stores.Forms;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Forms;

/// <summary>
/// The profile form. Every change is posted to /forms/validate (forms.js): the draft is stored in the session and the
/// translated errors come back, so Save is only enabled when the form is valid. Works without JS too (submit → errors).
/// </summary>
[Route("/forms")]
public sealed class FormsController(FormStore store, Texts text) : Controller
{
    private static FormDefinition Def => ProfileForm.Definition;

    [HttpGet("")]
    public IActionResult Index() => View(FormState.Of(Def, store.Values(Def), text));

    [HttpPost("validate")]
    public IActionResult Validate() => Json(LiveValidation.Run(Def, store, text, Request.Form));

    [HttpPost("")]
    public IActionResult Save()
    {
        var v = Def.Bind(Request.Form);
        store.UpdateDraft(Def, v);
        var state = FormState.Of(Def, v, text);
        if (!state.IsValid) return View(nameof(Index), state.TouchAll());
        store.Save(Def, v);
        TempData.Toast("success", text["form.saved"]);
        return RedirectToAction(nameof(Index));
    }

    [HttpPost("reset")]
    public IActionResult Reset()
    {
        store.Reset(Def);
        TempData.Toast("info", text["form.resetDone"]);
        return RedirectToAction(nameof(Index));
    }

    [HttpPost("cancel")]
    public IActionResult Cancel()
    {
        store.Discard(Def);
        TempData.Toast("info", text["form.cancelled"]);
        return RedirectToAction(nameof(Index));
    }
}
