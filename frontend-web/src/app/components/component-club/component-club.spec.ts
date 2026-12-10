import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentClub } from './component-club';

describe('ComponentClub', () => {
  let component: ComponentClub;
  let fixture: ComponentFixture<ComponentClub>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentClub],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentClub);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show an integrated archive section linking to club documents', () => {
    const section = fixture.nativeElement.querySelector('#documents-archives');

    expect(section).toBeTruthy();
    expect(section.querySelector('h2')?.textContent).toContain('Documents du club');
    expect(section.querySelector('a[href="/archive-documents"]')?.textContent).toContain(
      'Consulter les archives',
    );
  });
});
