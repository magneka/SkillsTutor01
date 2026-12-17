using DesignSystem.Config;
using DesignSystem.I18n;
using DesignSystem.Stores.Board;
using DesignSystem.Stores.Forms;
using DesignSystem.Stores.Language;
using DesignSystem.Stores.Table;
using DesignSystem.Stores.Toasts;
using DesignSystem.Stores.Ui;
using DesignSystem.Theme;
using Microsoft.Extensions.DependencyInjection;

namespace DesignSystem;

public static class ServiceSetup
{
    /// <summary>Config, theme, texts and the stores (singletons). Used by Program.cs and by the tests.</summary>
    public static IServiceCollection AddDesignSystem(this IServiceCollection services, DesignConfig config)
    {
        services.AddSingleton(config);
        services.AddSingleton(new ThemeVars(config));
        services.AddSingleton(TextCatalog.Default);
        services.AddSingleton<LanguageStore>();
        services.AddSingleton<UiStore>();
        services.AddSingleton<ToastStore>();
        services.AddSingleton<FormStore>();
        services.AddSingleton<TableStore>();
        services.AddSingleton<BoardStore>();
        return services;
    }
}
