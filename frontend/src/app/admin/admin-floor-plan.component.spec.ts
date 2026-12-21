import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminFloorPlanComponent } from './admin-floor-plan.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { settle } from '../../testing/sample-areas';

describe('AdminFloorPlanComponent', () => {
  let fixture: ComponentFixture<AdminFloorPlanComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdminFloorPlanComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminFloorPlanComponent);
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: [] });
    http.expectOne('/api/read/floorplans').flush({ result: [] });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('requires a picture and a description', async () => {
    await fixture.componentInstance.save();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#plan-file-error')?.textContent).toContain('Choose a picture.');
    expect(el.querySelector('#plan-description-error')?.textContent).toContain('Describe the plan in one sentence.');
    expect(el.querySelector('#plan-file')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('saves picture and description', async () => {
    const c = fixture.componentInstance;
    c.areaId = 1;
    c.image = 'data:image/png;base64,AA==';
    c.description = 'Three rooms in a row.';
    const saved = c.save();
    const req = http.expectOne('/api/admin/floorplan/1');
    expect(req.request.body).toEqual({ image: c.image, description: 'Three rooms in a row.' });
    req.flush({ message: 'ok' });
    await saved;
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
