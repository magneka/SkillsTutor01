using DesignSystem.Config;
using DesignSystem.Theme;

namespace DesignSystem.Tests;

public class ThemeTests
{
    [Fact]
    public void Scale_matches_the_design_system_build()
    {
        // reference values computed with the JavaScript colour code of the design system / SPA templates
        var s = Color.Scale("#405B06");
        Assert.Equal("#F0F2EB", s[50]);
        Assert.Equal("#9CAA7E", s[300]);
        Assert.Equal("#405B06", s[500]);
        Assert.Equal("#2D4004", s[700]);
        Assert.Equal("#182302", s[900]);
        Assert.Equal("#A0AD83", Color.MixColors("#405B06", "#FFFFFF", 0.5));
    }

    [Fact]
    public void Contrast_helpers()
    {
        Assert.Equal("#657445", Color.EnsureContrast("#A9C273", "#FFFFFF", 4.5));
        Assert.True(Color.Contrast(Color.EnsureContrast("#A9C273", "#FFFFFF", 4.5), "#FFFFFF") >= 4.5);
        Assert.Equal("#111111", Color.OnColor("#FFF1A9"));
        Assert.Equal("#FFFFFF", Color.OnColor("#262C03"));
        Assert.Equal(21, Math.Round(Color.Contrast("#000", "#fff")));
    }

    [Theory]
    [InlineData("#abc", "#AABBCC")]
    [InlineData("rgb(64, 91, 6)", "#405B06")]
    [InlineData("rgba(255 0 0 / .5)", "#FF0000")]
    public void Parses_css_colours(string input, string hex) => Assert.Equal(hex, Color.Hex(input));

    [Fact]
    public void Theme_vars_come_from_the_config()
    {
        var v = ThemeVars.Compute(T.Config);
        Assert.Equal(T.Config.Colors["primary"].ToUpperInvariant(), v["--primary"]);
        Assert.Contains("--primary-50", v.Keys);
        Assert.Contains("--danger-fg", v.Keys);
        Assert.StartsWith($"'{T.Config.Fonts.Body}'", v["--font-body"]);
        Assert.Equal(T.Config.Shape.BtnRadius, v["--btn-radius"]);
        Assert.StartsWith("html:root{", new ThemeVars(T.Config).Css());
    }

    [Fact]
    public void Changing_a_base_colour_changes_every_shade()
    {
        var c = T.Config with { Colors = new(T.Config.Colors) { ["primary"] = "#C62828" } };
        var v = ThemeVars.Compute(c);
        Assert.Equal("#C62828", v["--primary"]);
        Assert.Equal(Color.Scale("#C62828")[200], v["--primary-200"]);
    }

    [Fact]
    public void Fonts_url_lists_every_family_with_weights()
    {
        var url = ThemeVars.FontsUrl(T.Config);
        Assert.StartsWith("https://fonts.googleapis.com/css?family=", url);
        Assert.Contains(T.Config.Fonts.Body.Replace(" ", "+"), url);
        Assert.EndsWith("&display=swap", url);
    }

    [Fact]
    public void Config_is_embedded_and_parses_with_defaults()
    {
        Assert.False(string.IsNullOrEmpty(T.Config.Brand.Name));
        var c = DesignConfig.Parse("""{ "brand": { "name": "X" }, "colors": { "primary": "#123456" }, "fonts": {}, "shape": {} }""");
        Assert.Equal("X", c.Brand.Name);
        Assert.Equal([10, 50, 100], c.Table.PageSizes);
        Assert.Equal("nb", c.I18n.DefaultLanguage);
        Assert.Equal("#888888", c.Color("accent"));
    }
}
