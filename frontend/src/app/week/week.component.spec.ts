import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { WeekComponent } from './week.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle, signIn } from '../../testing/sample-areas';

describe('WeekComponent', () => {
  let fixture: ComponentFixture<WeekComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    signIn();
    await TestBed.configureTestingModule({ imports: [WeekComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(WeekComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
      .map(weekday => ({ date: '', weekday, areas: sampleAreas() }));
    http.expectOne('/api/read/overviewweek').flush({ result: days });
    await settle();
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows one section per working day for the first office', () => {
    expect(el.querySelectorAll('section.office').length).toBe(5);
    expect(el.querySelector('section.office li')?.textContent).toContain('Room 1.01');
    expect(el.textContent).toContain('You: Room 1.01');
  });

  it('links every day to its booking page', () => {
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.day-link'));
    expect(links.length).toBe(5);
    expect(links[0].getAttribute('href')).toMatch(/^\/today\?date=\d{4}-\d{2}-\d{2}$/);
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
