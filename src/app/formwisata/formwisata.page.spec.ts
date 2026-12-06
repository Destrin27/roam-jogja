import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormwisataPage } from './formwisata.page';

describe('FormwisataPage', () => {
  let component: FormwisataPage;
  let fixture: ComponentFixture<FormwisataPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FormwisataPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
