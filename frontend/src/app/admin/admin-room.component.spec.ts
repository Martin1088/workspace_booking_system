import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AdminRoomComponent } from './admin-room.component';
import { testProviders } from '../../testing/test-providers';
import { expectNoAxeViolations } from '../../testing/a11y';
import { sampleAreas, settle } from '../../testing/sample-areas';

describe('AdminRoomComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  async function open(url: string): Promise<HTMLElement> {
    await harness.navigateByUrl(url, AdminRoomComponent);
    http.expectOne('/api/read/overviewday').flush({ result: sampleAreas() });
    await settle();
    harness.detectChanges();
    await harness.fixture.whenStable();
    return harness.routeNativeElement as HTMLElement;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [...testProviders, provideRouter([
        { path: 'admin/room/:id', component: AdminRoomComponent },
        { path: 'admin/office/:areaId/new-room', component: AdminRoomComponent },
      ])],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('fills the form with the room', async () => {
    const el = await open('/admin/room/1');
    expect(el.querySelector('h1')?.textContent).toContain('Change Room 1.01');
    expect(el.querySelector<HTMLInputElement>('#room-name')?.value).toBe('Room 1.01');
  });

  it('asks on the page before deleting', async () => {
    const el = await open('/admin/room/1');
    el.querySelector<HTMLButtonElement>('#delete-room')!.click();
    harness.detectChanges();
    expect(el.querySelector('.confirm')?.textContent).toContain('Delete Room 1.01?');
  });

  it('keeps the saved name in the heading and the delete question while the field is edited', async () => {
    const el = await open('/admin/room/1');
    const input = el.querySelector<HTMLInputElement>('#room-name')!;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('#delete-room')!.click();
    harness.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('Change Room 1.01');
    expect(el.querySelector('.confirm')?.textContent).toContain('Delete Room 1.01?');
  });

  it('names the office when adding a room', async () => {
    const el = await open('/admin/office/2/new-room');
    expect(el.querySelector('h1')?.textContent).toContain('Add a room to Heidelberg');
  });

  it('has no axe violations', async () => {
    await open('/admin/room/1');
    await expectNoAxeViolations(harness.fixture);
  });
});
