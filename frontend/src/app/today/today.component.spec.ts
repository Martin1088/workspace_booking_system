import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { TodayComponent } from './today.component';
import { AnnouncerService } from '../services/announcer.service';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle, signIn } from '../../testing/sample-areas';

describe('TodayComponent', () => {
  let fixture: ComponentFixture<TodayComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.room-action button'));

  beforeEach(async () => {
    signIn();
    await TestBed.configureTestingModule({ imports: [TodayComponent], providers: testProviders }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TodayComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('lists offices in order, each room with a heading and a status line', () => {
    expect(Array.from(el.querySelectorAll('h2[id^="office-"]')).map(h => h.textContent?.trim())).toEqual(['Mannheim', 'Heidelberg']);
    expect(Array.from(el.querySelectorAll('h3')).map(h => h.textContent?.trim())).toEqual(['Room 1.01', 'Room 1.02', 'Room A']);
    expect(el.querySelector('.your-desk')?.textContent).toContain('Mannheim, Room 1.01');
  });

  it('names every button after its room and shows no button for a full room', () => {
    expect(buttons().map(b => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Leave Room 1.01', 'Join Room A']);
    expect(el.querySelector('.full-label')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.textContent).toContain('Full.');
  });

  it('does not show room descriptions', () => {
    expect(el.textContent).not.toContain('Quiet room');
  });

  it('joins a room and announces it', async () => {
    const announce = spyOn(TestBed.inject(AnnouncerService), 'announce');
    buttons()[1].click();
    const req = http.expectOne('/api/update/joinroom_id');
    expect(req.request.body.room_id).toBe(3);
    req.flush('ok');
    await settle();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();

    expect(announce).toHaveBeenCalledOnceWith(jasmine.stringMatching(/^You joined Room A in Heidelberg for /));
  });

  it('announces nothing when booking fails', async () => {
    const announce = spyOn(TestBed.inject(AnnouncerService), 'announce');
    buttons()[1].click();
    http.expectOne('/api/update/joinroom_id').flush({ message: 'Room is full' }, { status: 400, statusText: 'Bad Request' });
    await settle();

    expect(announce).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
