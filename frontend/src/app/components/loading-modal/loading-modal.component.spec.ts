import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoadingModalComponent } from './loading-modal.component';
import { testProviders } from '../../../testing/test-providers';
import { expectNoAxeViolations } from '../../../testing/a11y';

describe('LoadingModalComponent', () => {
  let component: LoadingModalComponent;
  let fixture: ComponentFixture<LoadingModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoadingModalComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(LoadingModalComponent);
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
