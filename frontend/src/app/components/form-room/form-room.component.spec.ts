import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormRoomComponent } from './form-room.component';
import { testProviders } from '../../../testing/test-providers';
import { expectNoAxeViolations } from '../../../testing/a11y';

describe('FormRoomComponent', () => {
  let component: FormRoomComponent;
  let fixture: ComponentFixture<FormRoomComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormRoomComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FormRoomComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture);
  });
});
