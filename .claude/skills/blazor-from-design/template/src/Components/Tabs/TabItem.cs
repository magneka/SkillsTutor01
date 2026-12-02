using Microsoft.AspNetCore.Components;

namespace DesignSystem.Components.Tabs;

/// <summary>A tab: id, label and content (rendered only while active).</summary>
public sealed record TabItem(string Id, string Label, RenderFragment? Content, bool Disabled = false);
