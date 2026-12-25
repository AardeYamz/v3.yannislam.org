import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { RESUME_URL, ResumeService } from './resume.service';

describe('ResumeService', () => {
    let service: ResumeService;

    const create = (platform: string) => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
        return TestBed.inject(ResumeService);
    };

    beforeEach(() => {
        service = create('browser');
    });

    describe('open()', () => {
        it('opens the published resume PDF', () => {
            vi.spyOn(window, 'open').mockReturnValue(null);

            service.open();

            expect(window.open).toHaveBeenCalledWith(RESUME_URL, '_blank', 'noopener');
        });

        it('does nothing during server-side rendering', () => {
            vi.spyOn(window, 'open').mockReturnValue(null);
            const serverService = create('server');

            serverService.open();

            expect(window.open).not.toHaveBeenCalled();
        });
    });
});
