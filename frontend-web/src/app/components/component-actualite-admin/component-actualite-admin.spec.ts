import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ActualiteService } from '../../services/actualite.service';
import { ComponentActualiteAdmin } from './component-actualite-admin';

describe('ComponentActualiteAdmin', () => {
  let fixture: ComponentFixture<ComponentActualiteAdmin>;
  const add = vi.fn();
  const navigate = vi.fn();
  const values = {
    titre: 'Nouveau titre',
    summary: 'Un résumé',
    corps: 'Le contenu de cette actualité.',
    date: '2026-12-09',
    image: '/images/volley2.jpg',
  };

  beforeEach(async () => {
    add.mockReset().mockReturnValue(of(undefined));
    navigate.mockReset();
    await TestBed.configureTestingModule({
      imports: [ComponentActualiteAdmin],
      providers: [
        { provide: ActualiteService, useValue: { add } },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ComponentActualiteAdmin);
    fixture.detectChanges();
  });

  it('requires every field and rejects whitespace-only content', () => {
    expect(fixture.nativeElement.querySelectorAll('.required-marker').length).toBe(4);
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('small').length).toBe(3);
    fixture.componentInstance['newsForm'].patchValue({ ...values, titre: '  ' });
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    expect(add).not.toHaveBeenCalled();
  });

  it('creates an actualité and returns to the list after the API succeeds', () => {
    fixture.componentInstance['newsForm'].setValue(values);
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    expect(add).toHaveBeenCalledWith(values);
    expect(navigate).toHaveBeenCalledWith(['/actualites']);
  });

  it('reports an API failure without navigating away', () => {
    add.mockReturnValue(throwError(() => new Error('Serveur indisponible')));
    fixture.componentInstance['newsForm'].setValue(values);
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Serveur indisponible',
    );
    expect(navigate).not.toHaveBeenCalled();
  });
});
