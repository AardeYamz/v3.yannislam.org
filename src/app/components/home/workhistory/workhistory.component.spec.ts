import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkHistoryComponent } from './workhistory.component';

describe('WorkHistoryComponent', () => {
    let component: WorkHistoryComponent;
    let fixture: ComponentFixture<WorkHistoryComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [WorkHistoryComponent]
        });

        fixture = TestBed.createComponent(WorkHistoryComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('defaults its inputs to an empty, non-subsection state', () => {
        expect(component.experienceList()).toEqual([]);
        expect(component.sectionId()).toBe('');
        expect(component.navNumber()).toBe('');
        expect(component.headingText()).toBe('');
        expect(component.subsection()).toBe(false);
    });

    it('reflects whatever is bound to experienceList/sectionId/navNumber/headingText/subsection', () => {
        const list = [{ title: 'Example Role', timeframe: '2024', description: ['Did things'] }];

        fixture.componentRef.setInput('experienceList', list);
        fixture.componentRef.setInput('sectionId', 'projects-college');
        fixture.componentRef.setInput('navNumber', '5.1.');
        fixture.componentRef.setInput('headingText', 'College Projects');
        fixture.componentRef.setInput('subsection', true);

        expect(component.experienceList()).toBe(list);
        expect(component.sectionId()).toBe('projects-college');
        expect(component.navNumber()).toBe('5.1.');
        expect(component.headingText()).toBe('College Projects');
        expect(component.subsection()).toBe(true);
    });

    it('alternates sides and renders every optional field of an entry', () => {
        fixture.componentRef.setInput('experienceList', [
            {
                title: 'First', organization: 'Org A', timeframe: '2024', subTitle: 'Team A',
                description: ['Did things'], skills: ['Angular'], imgs: ['a.png'],
                link: ['https://example.com/a'], demoLink: 'https://example.com/demo'
            },
            { title: 'Second', organization: 'Org B', description: ['More'], skills: ['CSS'], link: 'https://example.com/b' }
        ]);
        fixture.detectChanges();

        const rows = fixture.nativeElement.querySelectorAll('.workhistory-container') as NodeListOf<HTMLElement>;
        const classes = (row: HTMLElement, selector: string) => row.querySelector(selector)!.classList;

        expect(rows.length).toBe(2);
        expect(rows[0].querySelector('.workhistory-info-right')).not.toBeNull();
        expect(classes(rows[0], '.workhistory-title')).toContain('text-right');
        expect(classes(rows[0], '.workhistory-subtitle')).toContain('text-right');
        expect(classes(rows[0], '.workhistory-links')).toContain('text-right');
        expect(classes(rows[0], '.workhistory-skills')).toContain('justify-content-end');
        expect(rows[0].querySelectorAll('.workhistory-link').length).toBe(2);
        expect(rows[0].querySelector('img')!.getAttribute('src')).toBe('a.png');

        expect(rows[1].querySelector('.workhistory-info-left')).not.toBeNull();
        expect(classes(rows[1], '.workhistory-title')).toContain('text-left');
        expect(classes(rows[1], '.workhistory-subtitle')).toContain('text-left');
        expect(classes(rows[1], '.workhistory-links')).toContain('text-left');
        expect(classes(rows[1], '.workhistory-skills')).toContain('justify-content-start');
        expect(rows[1].querySelectorAll('.workhistory-link').length).toBe(1);
    });
});
