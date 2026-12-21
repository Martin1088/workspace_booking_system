import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { AnnouncerService } from './announcer.service';

describe('AnnouncerService', () => {
  it('clears first, so the same sentence is announced again, then clears itself', fakeAsync(() => {
    const announcer = TestBed.inject(AnnouncerService);
    announcer.announce('Saved.');
    expect(announcer.message()).toBe('');
    tick(50);
    expect(announcer.message()).toBe('Saved.');
    tick(7000);
    expect(announcer.message()).toBe('');
  }));
});
