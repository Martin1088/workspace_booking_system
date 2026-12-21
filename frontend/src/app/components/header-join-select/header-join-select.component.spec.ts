import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderJoinSelectComponent } from './header-join-select.component';
import { testProviders } from '../../../testing/test-providers';
import { expectNoAxeViolations } from '../../../testing/a11y';

describe('HeaderJoinSelectComponent', () => {
  let component: HeaderJoinSelectComponent;
  let fixture: ComponentFixture<HeaderJoinSelectComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderJoinSelectComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(HeaderJoinSelectComponent);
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
