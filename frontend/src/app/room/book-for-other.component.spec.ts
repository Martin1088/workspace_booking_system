import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { BookForOtherComponent } from './book-for-other.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle } from '../../testing/sample-areas';

describe('BookForOtherComponent', () => {
  let fixture: ComponentFixture<BookForOtherComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BookForOtherComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BookForOtherComponent);
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    http.expectOne('/api/read/users').flush({ result: ['lea.schmidt@example.org', 'tim.becker@example.org'] });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('offers the people from the backend in a labelled select', async () => {
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('label[for="person"]')?.textContent).toContain('Person');
    expect(Array.from(el.querySelectorAll('#person option')).map(o => o.textContent?.trim()))
      .toEqual(['Choose a person', 'lea.schmidt', 'tim.becker']);
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
