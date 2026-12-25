import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ThemeService } from 'src/app/services/theme/theme.service';
import { buildFallbackLogoDataUri } from './logo-fallback';

// Swaps a broken/erroring <img> (non-200, CORS-blocked, dead link, etc.) for
// a generated full-name placeholder, so third-party logo URLs rotting out
// from under us degrades gracefully instead of showing a broken-image icon.
// The placeholder is a static SVG data URI, so it can't pick up
// --md-sys-color-primary via CSS when the theme changes — re-render it explicitly
// whenever the theme's accent color changes instead.
@Directive({
  selector: 'img[appLogoFallback]',
  host: {
    '(error)': 'onError()',
  },
})
export class LogoFallbackDirective {
  private el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private themeService = inject(ThemeService);

  readonly organization = input('', { alias: 'appLogoFallback' });

  private readonly fellBack = signal(false);

  constructor() {
    effect(() => {
      const color = this.themeService.accentColor();
      if (this.fellBack()) {
        this.el.nativeElement.src = buildFallbackLogoDataUri(
          this.organization(),
          color,
        );
      }
    });
  }

  onError(): void {
    if (this.fellBack()) {
      return;
    }
    this.fellBack.set(true);
    this.el.nativeElement.src = buildFallbackLogoDataUri(
      this.organization(),
      this.themeService.accentColor(),
    );
  }
}
