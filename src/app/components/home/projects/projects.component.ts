import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AosDirective } from 'src/app/directives/aos/aos.directive';
import { SiteConfigService } from 'src/app/services/site-config/site-config.service';

import { ProjectLinksComponent } from '../project-links/project-links.component';
import { WorkHistoryComponent } from '../workhistory/workhistory.component';
import { ProjectsConfig } from 'src/app/services/site-config/site-config.model';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    RouterModule,
    AosDirective,
    ProjectLinksComponent,
    WorkHistoryComponent,
  ],
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsComponent {
  private configService = inject(SiteConfigService);

  get projects(): ProjectsConfig {
    return this.configService.projects;
  }
  get ui() {
    return this.configService.ui.projects;
  }
}
