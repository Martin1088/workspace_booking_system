import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { OfficesComponent } from './offices.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle } from '../../testing/sample-areas';

describe('OfficesComponent', () => {
  let fixture: ComponentFixture<OfficesComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OfficesComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(OfficesComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    http.expectOne('/api/read/floorplans').flush({ result: [{ area_id: 1, image: 'data:image/png;base64,AA==', description: 'Three rooms in a row.' }] });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('uses the uploaded description as alt text, and a generic one otherwise', () => {
    const imgs = Array.from(el.querySelectorAll('img'));
    expect(imgs.map(i => i.getAttribute('alt'))).toEqual(['Three rooms in a row.', 'Floor plan of the Heidelberg office']);
    expect(imgs[1].getAttribute('src')).toBe('assets/heidelberg.jpeg');
  });

  it('lists every room with its description', () => {
    expect(el.textContent).toContain('Room 1.01: Quiet room');
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
