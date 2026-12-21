import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfficeLayoutComponent } from './office-layout.component';
import { testProviders } from '../../testing/test-providers';

describe('OfficeLayoutComponent', () => {
  let component: OfficeLayoutComponent;
  let fixture: ComponentFixture<OfficeLayoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfficeLayoutComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OfficeLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
