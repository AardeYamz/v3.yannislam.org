import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AosDirective } from 'src/app/directives/aos/aos.directive';
import { domainFromUrl } from 'src/app/directives/link-preview/link-preview-card';
import { LinkPreviewDirective } from 'src/app/directives/link-preview/link-preview.directive';
import { IconComponent } from 'src/app/icons/icon.component';
import { ProjectLinkSection } from 'src/app/services/site-config/site-config.model';

// A numbered subsection of /projects holding a grid of external link cards,
// each with a hover preview. Used for both the active projects and the
// previous versions of this site (see projects.component.html).
@Component({
    selector: 'app-project-links',
    imports: [AosDirective, LinkPreviewDirective, IconComponent],
    templateUrl: './project-links.component.html',
    styleUrls: ['./project-links.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectLinksComponent {
  readonly section = input.required<ProjectLinkSection>();

  readonly domain = domainFromUrl;
}
