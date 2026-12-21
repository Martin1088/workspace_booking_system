import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormAreaComponent } from './form-area.component';
import { testProviders } from '../../../testing/test-providers';

describe('FormAreaComponent', () => {
  let component: FormAreaComponent;
  let fixture: ComponentFixture<FormAreaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormAreaComponent],
      providers: testProviders,
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FormAreaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
