using DesignSystem.Config;
using DesignSystem.I18n;
using DesignSystem.Stores.Board;
using DesignSystem.Stores.Forms;
using DesignSystem.Stores.Table;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
var root = builder.Environment.ContentRootPath;

// All colours, fonts, shapes, menu labels, table and language settings: design.config.json
var config = DesignConfig.Load(root);
builder.Services.AddSingleton(config);
builder.Services.AddSingleton(new ThemeVars(config));
builder.Services.AddSingleton(TextCatalog.Load(root));
// Texts for the request language (set by the localization middleware below)
builder.Services.AddScoped(sp => Texts.ForRequest(sp.GetRequiredService<TextCatalog>(), config));
builder.Services.AddSingleton<TableStore>();
builder.Services.AddScoped<FormStore>();
builder.Services.AddScoped<BoardStore>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(o => { o.Cookie.Name = "ds-session"; o.Cookie.HttpOnly = true; o.Cookie.IsEssential = true; o.IdleTimeout = TimeSpan.FromHours(8); });

builder.Services
    .AddControllersWithViews(o => o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))
    .AddRazorOptions(o =>
    {
        // Feature folders: Features/<Page>/{<Page>Controller.cs, Index.cshtml, nb/nn/en.json}
        o.ViewLocationFormats.Clear();
        o.ViewLocationFormats.Add("/Features/{1}/{0}.cshtml");
        o.ViewLocationFormats.Add("/Features/Shared/{0}.cshtml");
    });

var app = builder.Build();

if (!app.Environment.IsDevelopment()) app.UseExceptionHandler("/error");

var cultures = config.I18n.Languages.Select(l => I18nInfo.Locales[l]).ToArray();
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(I18nInfo.Locales[config.I18n.DefaultLanguage]),
    SupportedCultures = cultures.Select(c => new System.Globalization.CultureInfo(c)).ToList(),
    SupportedUICultures = cultures.Select(c => new System.Globalization.CultureInfo(c)).ToList(),
    // ?culture=en-GB for links and tests, then the "ds-lang" cookie. The browser's Accept-Language is ignored: nb is the default.
    RequestCultureProviders = [new QueryStringRequestCultureProvider(), new CookieRequestCultureProvider { CookieName = LanguageCookie.Name }],
});
app.UseStaticFiles();
app.UseRouting();
app.UseSession();
app.MapControllers();

app.Run();

/// <summary>Exposed for WebApplicationFactory in the tests.</summary>
public partial class Program;

public static class LanguageCookie
{
    public const string Name = "ds-lang";
}
