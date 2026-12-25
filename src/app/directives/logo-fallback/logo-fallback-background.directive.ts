import {
  Directive,
  effect,
  ElementRef,
  OnChanges,
  PLATFORM_ID,
  SimpleChanges,
  inject,
  input,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ThemeService } from 'src/app/services/theme/theme.service';
import { buildFallbackLogoDataUri } from './logo-fallback';

// Background-image counterpart to LogoFallbackDirective. CSS background-image
// has no error event, so a dead/placeholder logo URL (e.g. config.json's
// "data:," sentinel for orgs without a logo) just renders as an empty
// background instead of degrading gracefully like the foreground <img> tiles
// do. Probe the URL with a throwaway Image() and swap to the same generated
// placeholder SVG on failure, so the watermark background matches the logo.
@Directive({
  selector: '[appLogoFallbackBg]',
})
export class LogoFallbackBackgroundDirective implements OnChanges {
  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  private themeService = inject(ThemeService);

  readonly src = input('', { alias: 'appLogoFallbackBg' });
  readonly appLogoFallbackBgOrg = input('');

  private readonly failed = signal(false);
  private readonly isBrowser: boolean;

  constructor() {
    const platformId = inject(PLATFORM_ID);

    this.isBrowser = isPlatformBrowser(platformId);
    effect(() => {
      const color = this.themeService.accentColor();
      if (this.failed()) {
        this.setBackground(
          buildFallbackLogoDataUri(this.appLogoFallbackBgOrg(), color),
        );
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['src']) {
      this.failed.set(false);
      // `Image` doesn't exist under Domino (server-side DOM emulation used
      // during prerendering) - there's no error event to probe there anyway,
      // so just set the background directly and let the real browser probe
      // it (and correct to the fallback if needed) once it hydrates.
      if (this.isBrowser) {
        this.probe(this.src());
      } else {
        this.setBackground(this.src());
      }
    }
  }

  private probe(src: string): void {
    const image = new Image();
    image.onload = () => {
      if (!this.failed()) {
        this.setBackground(src);
      }
    };
    image.onerror = () => {
      this.failed.set(true);
      this.setBackground(
        buildFallbackLogoDataUri(
          this.appLogoFallbackBgOrg(),
          this.themeService.accentColor(),
        ),
      );
    };
    image.src = src;
  }

  private setBackground(url: string): void {
    // Still quoted even though buildFallbackLogoDataUri() percent-encodes its
    // SVG now: a url(...) token with any of ()'"\\ in it is fragile, and the
    // fallback URL can also be the config's own value here, not just a data
    // URI. The two escapes keep the quoted form intact whatever arrives.
    const safeUrl = url.replace(/\\/g, '%5C').replace(/"/g, '%22');
    this.el.nativeElement.style.backgroundImage = `url("${safeUrl}")`;
  }
}
