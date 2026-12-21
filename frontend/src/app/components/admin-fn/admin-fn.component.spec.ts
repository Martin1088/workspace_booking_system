import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminFnComponent } from './admin-fn.component';
import { testProviders } from '../../../testing/test-providers';
import { expectNoAxeViolations } from '../../../testing/a11y';

describe('AdminFnComponent', () => {
  let component: AdminFnComponent;
  let fixture: ComponentFixture<AdminFnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminFnComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AdminFnComponent);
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
