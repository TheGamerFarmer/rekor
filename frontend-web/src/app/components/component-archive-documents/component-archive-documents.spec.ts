import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentArchiveDocuments } from './component-archive-documents';

describe('ComponentArchiveDocuments', () => {
  let component: ComponentArchiveDocuments;
  let fixture: ComponentFixture<ComponentArchiveDocuments>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentArchiveDocuments],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentArchiveDocuments);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
