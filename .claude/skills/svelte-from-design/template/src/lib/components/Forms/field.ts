/** Props shared by every labelled field. */
export interface FieldBase { label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; class?: string }

export const describedBy = (id: string, help?: string, error?: string) => [help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
