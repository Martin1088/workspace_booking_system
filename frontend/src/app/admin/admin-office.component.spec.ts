import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminOfficeComponent } from './admin-office.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';

describe('AdminOfficeComponent', () => {
  let fixture: ComponentFixture<AdminOfficeComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdminOfficeComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminOfficeComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('adds an office', async () => {
    fixture.componentInstance.name = 'Karlsruhe';
    const saved = fixture.componentInstance.save();
    const req = http.expectOne('/api/admin/createarea');
    expect(req.request.body).toEqual({ area_name: 'Karlsruhe' });
    req.flush({ message: 'ok' });
    await saved;
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
