import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ActualiteService } from '../../services/actualite.service';
import { ComponentActualiteAdmin } from './component-actualite-admin';

describe('ComponentActualiteAdmin', () => {
  let fixture: ComponentFixture<ComponentActualiteAdmin>;
  const add = vi.fn();
  const update = vi.fn();
  const getById = vi.fn();
  const navigate = vi.fn();
  const route = {
    snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) },
  };
  const values = {
    titre: 'Nouveau titre',
    summary: 'Un résumé',
    corps: 'Le contenu de cette actualité.',
    date: '2026-12-09',
    image: '/images/volley2.jpg',
  };

  beforeEach(async () => {
    add.mockReset().mockReturnValue(of(undefined));
    update.mockReset().mockReturnValue(of(undefined));
    getById.mockReset().mockReturnValue(of({ ...values, id: 'news-1' }));
    navigate.mockReset();
    route.snapshot.paramMap = convertToParamMap({});
    route.snapshot.queryParamMap = convertToParamMap({});
    await TestBed.configureTestingModule({
      imports: [ComponentActualiteAdmin],
      providers: [
        { provide: ActualiteService, useValue: { add, update, getById } },
        { provide: ActivatedRoute, useValue: route },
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

  it('keeps the image file picker disabled until photo uploads are supported', () => {
    const input = fixture.nativeElement.querySelector('#image') as HTMLInputElement;
    expect(input.type).toBe('file');
    expect(input.accept).toBe('image/jpeg,image/png');
    expect(input.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#photo-unavailable')).toBeNull();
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

  it('returns to administration after creation from its list', () => {
    route.snapshot.queryParamMap = convertToParamMap({ retour: 'administration' });
    const adminFixture = TestBed.createComponent(ComponentActualiteAdmin);
    adminFixture.detectChanges();
    adminFixture.componentInstance['newsForm'].setValue(values);
    adminFixture.nativeElement.querySelector('button[type="submit"]').click();
    expect(navigate).toHaveBeenCalledWith(['/admin/actualites']);
  });

  it('loads and updates an existing actualité without changing its original time', () => {
    route.snapshot.paramMap = convertToParamMap({ id: 'news-1' });
    getById.mockReturnValue(of({ ...values, id: 'news-1', date: '2026-12-09T10:00:00.000Z' }));
    const editFixture = TestBed.createComponent(ComponentActualiteAdmin);
    editFixture.detectChanges();
    expect(getById).toHaveBeenCalledWith('news-1');
    expect(editFixture.nativeElement.querySelector('h1').textContent).toContain('Modifier');
    expect(editFixture.componentInstance['newsForm'].value.date).toBe('2026-12-09');
    editFixture.componentInstance['newsForm'].patchValue({ titre: 'Titre modifié' });
    editFixture.nativeElement.querySelector('button[type="submit"]').click();
    expect(update).toHaveBeenCalledWith('news-1', {
      ...values,
      titre: 'Titre modifié',
      date: '2026-12-09T10:00:00.000Z',
    });
    expect(navigate).toHaveBeenCalledWith(['/admin/actualites']);
  });

  it('uses the selected date when updating an actualité', () => {
    route.snapshot.paramMap = convertToParamMap({ id: 'news-1' });
    getById.mockReturnValue(of({ ...values, id: 'news-1', date: '2026-12-09T10:00:00.000Z' }));
    const editFixture = TestBed.createComponent(ComponentActualiteAdmin);
    editFixture.detectChanges();
    editFixture.componentInstance['newsForm'].patchValue({ date: '2026-12-10' });
    editFixture.nativeElement.querySelector('button[type="submit"]').click();
    expect(update).toHaveBeenCalledWith('news-1', { ...values, date: '2026-12-10' });
  });

  it('prevents editing until the existing actualité has loaded and reports errors', () => {
    route.snapshot.paramMap = convertToParamMap({ id: 'news-1' });
    const response = new Subject<never>();
    getById.mockReturnValue(response);
    const editFixture = TestBed.createComponent(ComponentActualiteAdmin);
    editFixture.detectChanges();
    expect(editFixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    expect(editFixture.nativeElement.querySelector('form')).toBeNull();
    response.error(new Error('Actualité indisponible'));
    editFixture.detectChanges();
    expect(editFixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Actualité indisponible',
    );
    expect(editFixture.nativeElement.querySelector('form')).toBeNull();
    expect(update).not.toHaveBeenCalled();
  });
});
