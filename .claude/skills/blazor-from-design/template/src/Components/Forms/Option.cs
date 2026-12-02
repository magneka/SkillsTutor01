namespace DesignSystem.Components.Forms;

/// <summary>An option of a select or a radio/checkbox group.</summary>
public sealed record Option(string Value, string Label, bool Disabled = false);

/// <summary>An item of a <see cref="DualList"/>. Disabled = can't be picked; locked = a chosen item that can't be removed.</summary>
public sealed record DualListOption(string Value, string Label, bool Disabled = false, bool Locked = false);
