import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminComponent } from './admin.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle } from '../../testing/sample-areas';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdminComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('links every room and every office action', () => {
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map(a => a.getAttribute('href'));
    expect(links).toContain('/admin/room/1');
    expect(links).toContain('/admin/office/2/floor-plan');
    expect(links).toContain('/admin/office/new');
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
