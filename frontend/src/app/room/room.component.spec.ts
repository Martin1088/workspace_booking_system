import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { RoomComponent } from './room.component';
import { AnnouncerService } from '../services/announcer.service';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle, signIn } from '../../testing/sample-areas';

describe('RoomComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let el: HTMLElement;

  async function open(url: string): Promise<void> {
    await harness.navigateByUrl(url, RoomComponent);
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    harness.detectChanges();
    el = harness.routeNativeElement as HTMLElement;
  }

  beforeEach(async () => {
    signIn();
    TestBed.configureTestingModule({
      providers: [...testProviders, provideRouter([{ path: 'room/:id', component: RoomComponent }])],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows the description, everyone in and a Join button for a free room', async () => {
    await open('/room/3?date=2026-12-22');
    expect(el.querySelector('h1')?.textContent).toContain('Room A, Heidelberg');
    expect(el.querySelector('.sub')?.textContent).toContain('Tuesday 22 December');
    expect(el.textContent).toContain('Window side');
    expect(el.textContent).toContain('Nobody yet.');
    expect(el.querySelector('.btn-block')?.textContent).toContain('Join Room A');
  });

  it('removes someone else and announces it', async () => {
    await open('/room/2');
    const announce = spyOn(TestBed.inject(AnnouncerService), 'announce');
    const remove = el.querySelector<HTMLButtonElement>('.panel li button')!;
    expect(remove.textContent?.replace(/\s+/g, ' ').trim()).toBe('Remove lea.schmidt');
    remove.click();
    http.expectOne('/api/delete/joinroom/101').flush('ok');
    await settle();
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    expect(announce).toHaveBeenCalledWith(jasmine.stringMatching(/^lea.schmidt was removed from Room 1.02/));
  });

  it('says so for a room that does not exist', async () => {
    await open('/room/99');
    expect(el.querySelector('h1')?.textContent).toContain('Room not found');
  });

  it('has no axe violations', async () => {
    await open('/room/1');
    await expectNoAxeViolations(harness.fixture as ComponentFixture<unknown>);
  });
});
