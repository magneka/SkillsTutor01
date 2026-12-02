using DesignSystem.I18n;
using DesignSystem.Infrastructure;
using DesignSystem.Stores.Forms;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Modals;

public sealed record ModalsModel(FormState Invite, bool OpenInvite);

/// <summary>Confirm/alert dialogs (client side, modal.js) and a form in a modal (validated live, saved on the server).</summary>
[Route("/modals")]
public sealed class ModalsController(FormStore store, Texts text) : Controller
{
    private static FormDefinition Def => InviteForm.Definition;

    [HttpGet("")]
    public IActionResult Index([FromQuery] string? open) => View(new ModalsModel(FormState.Of(Def, store.Values(Def), text), open == "form"));

    [HttpPost("validate")]
    public IActionResult Validate() => Json(LiveValidation.Run(Def, store, text, Request.Form));

    [HttpPost("invite")]
    public IActionResult Save()
    {
        var v = Def.Bind(Request.Form);
        store.UpdateDraft(Def, v);
        var state = FormState.Of(Def, v, text);
        if (!state.IsValid) return View(nameof(Index), new ModalsModel(state.TouchAll(), true));
        store.Save(Def, v);
        TempData.Toast("success", text["form.saved"]);
        return RedirectToAction(nameof(Index));
    }

    [HttpPost("invite/reset")]
    public IActionResult Reset()
    {
        store.Reset(Def);
        return RedirectToAction(nameof(Index), new { open = "form" });
    }

    [HttpPost("invite/cancel")]
    public IActionResult Cancel()
    {
        store.Discard(Def);
        TempData.Toast("info", text["form.cancelled"]);
        return RedirectToAction(nameof(Index));
    }
}
