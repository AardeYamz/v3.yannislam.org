import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FadeStaggerDirective } from 'src/app/directives/fade-stagger/fade-stagger.directive';
import { AnalyticsService } from 'src/app/services/analytics/analytics.service';
import { ScrollService } from 'src/app/services/scroll/scroll.service';
import { SiteConfigService } from 'src/app/services/site-config/site-config.service';
import { LinkPreviewDirective } from '../../../directives/link-preview/link-preview.directive';
import { IconComponent } from 'src/app/icons/icon.component';
import { Contact, FooterConfig } from 'src/app/services/site-config/site-config.model';

@Component({
    selector: 'app-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LinkPreviewDirective, DatePipe, IconComponent, FadeStaggerDirective],
})
export class FooterComponent {
    analyticsService = inject(AnalyticsService);
    configService = inject(SiteConfigService);
    private scrollService = inject(ScrollService);

    // Getters, not fields: the language can change while the footer is mounted.
    get socials(): Contact[] { return this.configService.contacts; }
    // Selected by protocol, not by the display name "Email": the name is
    // content (the UI strings are translated), while `mailto:` is what
    // actually makes an entry the email contact.
    private static isEmail = (contact: Contact) => contact.url.startsWith('mailto:');
    get mobileSocials(): Contact[] { return this.socials.filter((contact) => !FooterComponent.isEmail(contact)); }
    // Email is always in config.json's contact list (see CLAUDE.md's
    // "Add a New Social Link" section) -- non-null assertion rather
    // than an optional type that every consumer would then need to
    // guard against for a contact that's never actually missing.
    get email(): Contact { return this.socials.find(FooterComponent.isEmail)!; }
    get footer(): FooterConfig { return this.configService.footer; }
    get ui() { return this.configService.ui.footer; }
    currentDate = new Date();

    // Small threshold so momentum/overscroll right at the end of the page
    // still counts as "at the bottom" instead of requiring the scroll
    // position to land on the exact last pixel.
    private static readonly BOTTOM_THRESHOLD_PX = 4;

    // Whether the page is scrolled all the way to the bottom — on wide
    // viewports this collapses the fixed side bars (footer-left-bar /
    // footer-right-bar) into a single inline row within the footer itself,
    // mirroring the layout already used on mobile. Used to be computed from
    // this component's own `window:scroll`/`window:resize` listeners,
    // re-reading `document.documentElement.scrollHeight` (a forced layout)
    // on every single scroll event. Derived from the shared ScrollService
    // instead — one passive listener and one cached `maxScroll` (recomputed
    // only on resize) for the whole page, rather than every scroll-driven
    // component doing its own layout read per tick.
    readonly atBottom = computed(() =>
        this.scrollService.y() >= this.scrollService.maxScroll() - FooterComponent.BOTTOM_THRESHOLD_PX
    );

}
