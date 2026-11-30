import { TestBed } from '@angular/core/testing';
import { LinkPreviewService } from 'src/app/directives/link-preview/link-preview.service';
import { ProjectLinkSection } from 'src/app/services/site-config/site-config.model';
import { ProjectLinksComponent } from './project-links.component';

const section: ProjectLinkSection = {
    sectionId: 'projects-active',
    navNumber: '5.1.',
    headingText: 'Active Projects',
    list: [
        { title: 'One', description: 'First', link: 'https://github.com/example/one', icon: 'fa-github', image: 'one.jpg', badge: 'This website', live: { url: 'https://live.example.com', label: 'live.example.com' } },
        { title: 'Two', description: 'Second', link: 'https://www.example.com', icon: 'fa-up-right-from-square', image: 'two.jpg' }
    ]
};

describe('ProjectLinksComponent', () => {
    const preview = { show: vi.fn(), hide: vi.fn() };

    async function render(): Promise<HTMLElement> {
        TestBed.configureTestingModule({
            providers: [{ provide: LinkPreviewService, useValue: preview }]
        });
        const fixture = TestBed.createComponent(ProjectLinksComponent);
        fixture.componentRef.setInput('section', section);
        await fixture.whenStable();
        return fixture.nativeElement;
    }

    it('renders the heading under the section id', async () => {
        const host = await render();
        const heading = host.querySelector('#projects-active h3');
        expect(heading?.textContent).toContain('5.1.');
        expect(heading?.textContent).toContain('Active Projects');
    });

    it('renders a card per project with its link, description and domain', async () => {
        const host = await render();
        const cards = host.querySelectorAll<HTMLAnchorElement>('a.project-link-card');
        expect(cards.length).toBe(2);
        expect(cards[0].getAttribute('href')).toBe('https://github.com/example/one');
        expect(cards[0].getAttribute('target')).toBe('_blank');
        expect(cards[0].getAttribute('rel')).toContain('noopener');
        expect(cards[0].textContent).toContain('First');
        expect(cards[1].textContent).toContain('example.com');
    });

    it('labels only the entries with a badge', async () => {
        const host = await render();
        const badges = host.querySelectorAll('.project-link-badge');
        expect(badges.length).toBe(1);
        expect(badges[0].textContent).toContain('This website');
    });

    it('adds a second link only to the entries with a live site', async () => {
        const host = await render();
        const links = host.querySelectorAll<HTMLAnchorElement>('a.project-link-live');
        expect(links.length).toBe(1);
        expect(links[0].getAttribute('href')).toBe('https://live.example.com');
        expect(links[0].getAttribute('target')).toBe('_blank');
        expect(links[0].getAttribute('rel')).toContain('noopener');
        expect(links[0].textContent?.trim()).toBe('live.example.com');
        expect(links[0].closest('a.project-link-card')).toBeNull();
    });

    it('shows and hides the hover preview', async () => {
        const host = await render();
        const card = host.querySelector<HTMLAnchorElement>('a.project-link-card')!;
        card.dispatchEvent(new Event('mouseenter'));
        expect(preview.show).toHaveBeenCalledWith(card, {
            icon: 'fa-github', title: 'One', url: 'https://github.com/example/one', image: 'one.jpg'
        });
        card.dispatchEvent(new Event('mouseleave'));
        expect(preview.hide).toHaveBeenCalled();
    });
});
