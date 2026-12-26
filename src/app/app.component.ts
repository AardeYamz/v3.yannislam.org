import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  PLATFORM_ID,
  afterNextRender,
  effect,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { inject as injectVercelAnalytics } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { wasServerPrerendered } from 'src/app/utils/hydration';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from 'src/app/components/general/header/header.component';
import { FooterComponent } from 'src/app/components/general/footer/footer.component';
import { LanguageService } from 'src/app/services/language/language.service';
import { SiteConfigService } from 'src/app/services/site-config/site-config.service';
import { SeoService } from 'src/app/services/seo/seo.service';
import { LoadingScreenComponent } from 'src/app/components/general/loading-screen/loading-screen.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    LoadingScreenComponent,
  ],
})
export class AppComponent implements OnInit {
  private platformId = inject(PLATFORM_ID);
  private languageService = inject(LanguageService);
  private configService = inject(SiteConfigService);
  private seo = inject(SeoService);

  // Header is kept out of the DOM (see app.component.html's `@if`) until the
  // loading screen finishes: it mounts underneath that opaque, full-screen
  // overlay otherwise, so its :enter stagger animation plays out completely
  // hidden and is never actually seen. For a genuine cold client bootstrap
  // that's exactly right, and this field's `false` default handles it -
  // onLoadingScreenFinished() flips it once the real animation completes.
  //
  // Two other cases need `headerReady` true immediately instead, set below:
  // server rendering (nothing animates there at all - LoadingScreenComponent
  // never even calls playIntro()/playOutro() server-side, so nothing would
  // ever flip this if it waited on the event) and a client hydrating that
  // server output (needs to start matching what the server rendered, or
  // Angular's hydration reconciliation sees this `@if` block disagree with
  // what the prerendered DOM actually contains). Both keep the header (and
  // everything under router-outlet, which isn't gated at all) present in
  // the HTML for SEO/crawlability, independent of whether the loading
  // screen's animation has visually finished - that overlay covers the
  // whole viewport (z-index 9999) regardless, so it doesn't matter that
  // what's under it is already "ready" before the animation reveals it.
  headerReady = false;

  constructor() {
    if (!isPlatformBrowser(this.platformId) || wasServerPrerendered()) {
      this.headerReady = true;
    }

    // The prerendered HTML and the first client render are English (what
    // hydration must match); switch to the saved/host language right after
    // that first render, under the loading screen. Only a non-English
    // language touches the title/description tags (index.html authors the
    // English ones, see ngOnInit).
    afterNextRender(() => void this.languageService.init());
    effect(() => {
      const lang = this.languageService.language();
      if (lang === 'en' && !this.languageSwitched) return;
      this.languageSwitched = true;
      this.languageService.applyToDocument(lang, this.configService.ui.meta);
    });
  }

  private languageSwitched = false;

  ngOnInit(): void {
    // Title/description/keywords/OG/Twitter tags are authored once in index.html -
    // do not touch them here. This used to call Title/Meta service setters, but
    // since app.routes.server.ts prerenders this component at build time, that
    // overwrote the real tags with weaker, duplicate ones in every static page.

    // Canonical / og:url / twitter:url are the one exception: they differ per
    // route, so SeoService updates just their values (see seo.service.ts).
    this.seo.init();

    // Vercel Web Analytics + Speed Insights, additive to the existing
    // gtag.js-based AnalyticsService (see analytics.service.ts). Both
    // `inject()` calls are already no-ops when `window` is undefined, but the
    // isPlatformBrowser() guard is kept as defensive belt-and-braces since this
    // component is now also rendered server-side during prerendering.
    if (isPlatformBrowser(this.platformId)) {
      injectVercelAnalytics();
      injectSpeedInsights();
    }
  }

  onLoadingScreenFinished(): void {
    this.headerReady = true;
  }
}
