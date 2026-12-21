import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TodayComponent } from './today.component';
import { testProviders } from '../../testing/test-providers';

describe('TodayComponent', () => {
  let component: TodayComponent;
  let fixture: ComponentFixture<TodayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TodayComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TodayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
