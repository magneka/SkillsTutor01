using System.Globalization;
using DesignSystem;
using DesignSystem.Config;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;

// Numbers in markup (SVG coordinates, CSS) must not follow the browser language; texts are formatted with Texts.Culture.
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
CultureInfo.DefaultThreadCurrentUICulture = CultureInfo.InvariantCulture;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");
builder.Services.AddDesignSystem(DesignConfig.Load());

await builder.Build().RunAsync();
