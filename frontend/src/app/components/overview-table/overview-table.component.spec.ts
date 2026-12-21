import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverviewTableComponent } from './overview-table.component';
import { testProviders } from '../../../testing/test-providers';
import { expectNoAxeViolations } from '../../../testing/a11y';

describe('OverviewTableComponent', () => {
  let component: OverviewTableComponent;
  let fixture: ComponentFixture<OverviewTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverviewTableComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OverviewTableComponent);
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
