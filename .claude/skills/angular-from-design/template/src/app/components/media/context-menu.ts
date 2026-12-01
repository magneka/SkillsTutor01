import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';

export interface MenuItem { id: string; label: string; icon?: IconName }

/** Positioned menu with arrow-key navigation; closes on Escape or outside click. */
@Component({ selector: 'ds-context-menu', imports: [Icon], templateUrl: './context-menu.html' })
export class ContextMenu {
  readonly at = input<{ x: number; y: number } | null>(null);
  readonly items = input.required<MenuItem[]>();
  readonly label = input('Image menu');
  readonly selected = output<string>();
  readonly closed = output<void>();
  protected readonly pos = signal({ left: 0, top: 0 });
  private readonly menuRef = viewChild<ElementRef<HTMLUListElement>>('menu');

  constructor() {
    effect((onCleanup) => {
      const p = this.at(), menu = this.menuRef()?.nativeElement;
      if (!p || !menu) return;
      const r = menu.getBoundingClientRect();
      this.pos.set({ left: Math.min(p.x, window.innerWidth - r.width - 8), top: Math.min(p.y, window.innerHeight - r.height - 8) });
      menu.querySelector('button')?.focus();
      const off = (e: Event) => { if (!menu.contains(e.target as Node)) this.closed.emit(); };
      const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') this.closed.emit(); };
      document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
      onCleanup(() => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); });
    });
  }
  protected pick(id: string): void { this.selected.emit(id); this.closed.emit(); }
  protected onKey(e: KeyboardEvent): void {
    const b = [...(this.menuRef()?.nativeElement.querySelectorAll('button') ?? [])], i = b.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
  }
}
