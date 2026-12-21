import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { WeeklyBookingComponent } from './weekly-booking.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle } from '../../testing/sample-areas';

describe('WeeklyBookingComponent', () => {
  let fixture: ComponentFixture<WeeklyBookingComponent>;
  let component: WeeklyBookingComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WeeklyBookingComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(WeeklyBookingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('refuses to book without a day and says why', async () => {
    await component.submit();
    fixture.detectChanges();
    const error = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(error?.textContent).toContain('Choose at least one day.');
  });

  it('describes the booking in one sentence', () => {
    component.chosen = { 1: true, 3: true };
    component.weeks = 2;
    expect(component.dates.length).toBe(4);
    expect(component.summary).toMatch(/^Every Monday and Wednesday from .+ to .+: 4 days\.$/);
  });

  it('has a checkbox with a label for every working day', () => {
    const el = fixture.nativeElement as HTMLElement;
    const boxes = el.querySelectorAll('input[type="checkbox"]');
    expect(boxes.length).toBe(5);
    boxes.forEach(b => expect(el.querySelector(`label[for="${b.id}"]`)).not.toBeNull());
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
