import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
} from '@angular/core';
import { OwlOptions, CarouselModule } from 'ngx-owl-carousel-o';
import { IconComponent } from 'src/app/icons/icon.component';
import { WorkHistoryEntry } from 'src/app/services/site-config/site-config.model';
import { AosDirective } from '../../../directives/aos/aos.directive';
import { LogoFallbackDirective } from '../../../directives/logo-fallback/logo-fallback.directive';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { LogoFallbackBackgroundDirective } from '../../../directives/logo-fallback/logo-fallback-background.directive';
import { SiteConfigService } from 'src/app/services/site-config/site-config.service';
import { LinkifyPipe } from '../../../pipes/linkify/linkify.pipe';

@Component({
  selector: 'app-workhistory',
  templateUrl: './workhistory.component.html',
  styleUrls: ['./workhistory.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AosDirective,
    CarouselModule,
    LogoFallbackDirective,
    NgClass,
    NgTemplateOutlet,
    LogoFallbackBackgroundDirective,
    LinkifyPipe,
    IconComponent,
  ],
})
export class WorkHistoryComponent {
  // Reused for both work/volunteering experience entries and college
  // project cards (see home.component.html / projects.component.html) --
  // genuinely either shape depending on which section renders it.
  private configService = inject(SiteConfigService);
  get ui() {
    return this.configService.ui.workhistory;
  }

  experienceList = input<WorkHistoryEntry[]>([]);
  sectionId = input('');
  navNumber = input('');
  headingText = input('');
  subsection = input(false);

  // config.json's `link` is a bare string for college projects but a
  // one-element array for experience entries (see WorkHistoryEntry). Binding
  // the array straight to [href] only worked because String(['url']) is
  // 'url'; a second link in an entry would render "url1,url2" and silently
  // break the anchor. Normalise both shapes to one href.
  readonly firstLink = (link: WorkHistoryEntry['link']): string =>
    Array.isArray(link) ? (link[0] ?? '') : (link ?? '');

  customOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: false,
    navSpeed: 700,
    items: 1,
    autoplay: true,
    autoplayTimeout: 3000,
  };
}
