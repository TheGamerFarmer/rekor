import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ComponentEvenementAdmin } from './component-evenement-admin';
import { EvenementService } from '../../services/evenement.service';
import { defaultEvenements } from '../component-evenement/evenements.data';

describe('ComponentEvenementAdmin', () => {
  let fixture: ComponentFixture<ComponentEvenementAdmin>;
  let add: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    add = vi.fn(() => of(undefined));
    update = vi.fn(() => of(undefined));
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementAdmin],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => null } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: EvenementService,
          useValue: { loadEvent: () => of(undefined), add, update },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementAdmin);
    fixture.detectChanges();
  });

  it('requires the event form fields', () => {
    expect(fixture.nativeElement.querySelectorAll('.required-marker').length).toBe(7);
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('small').length).toBeGreaterThan(0);
    expect(add).not.toHaveBeenCalled();
  });

  it('adds a valid event through the service', () => {
    fixture.componentInstance['eventForm'].patchValue({
      name: 'Nouveau match',
      type: 'Match amical',
      date: '2026-12-12',
      time: '18:00',
      duration: 90,
      place: 'Gymnase de Gières',
      description: 'Un match amical à domicile.',
    });

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(add).toHaveBeenCalledWith(expect.objectContaining({ name: 'Nouveau match' }));
    expect(add.mock.calls[0][0]).toEqual(
      expect.objectContaining({ date: '2026-12-12T18:00:00.000Z' }),
    );
    expect(add.mock.calls[0][0]).toEqual(
      expect.objectContaining({ duration: 90, group: 'Nouveau match' }),
    );
    expect(add.mock.calls[0][0]).not.toHaveProperty('time');
  });

  it('loads an existing event for editing', async () => {
    const event = { ...defaultEvenements[0], date: '2026-10-11T00:30:00+02:00' };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementAdmin],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => String(event.id) } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: EvenementService,
          useValue: { loadEvent: () => of(event), add, update },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementAdmin);
    fixture.detectChanges();

    expect(fixture.componentInstance['isEditing']()).toBe(true);
    expect(fixture.componentInstance['eventForm'].getRawValue().name).toBe(event.name);
    expect(fixture.componentInstance['eventForm'].getRawValue().date).toBe('2026-10-10');
    expect(fixture.componentInstance['eventForm'].getRawValue().time).toBe('22:30');
    expect(fixture.componentInstance['eventForm'].getRawValue().duration).toBe(event.duration);
    expect(fixture.nativeElement.querySelector('#time').readOnly).toBe(false);
    expect(fixture.nativeElement.querySelector('label[for="time"]').textContent).not.toContain(
      'UTC',
    );
  });

  it('updates an existing event with date and time combined', async () => {
    const event = defaultEvenements[0];
    const updateExisting = vi.fn(() => of(undefined));
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementAdmin],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => String(event.id) } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: EvenementService,
          useValue: { loadEvent: () => of(event), add, update: updateExisting },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementAdmin);
    fixture.detectChanges();
    fixture.componentInstance['eventForm'].patchValue({ time: '21:15' });
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(updateExisting).toHaveBeenCalledWith(
      String(event.id),
      expect.objectContaining({ date: '2026-10-10T21:15:00.000Z' }),
    );
    const updatePayload = (updateExisting.mock.calls as unknown[][])[0]?.[1] as
      Record<string, unknown> | undefined;
    expect(updatePayload).toBeDefined();
    expect(updatePayload).not.toHaveProperty('time');
  });

  it('keeps the form open and shows the error if the backend rejects the update', async () => {
    const event = defaultEvenements[0];
    const navigate = vi.fn();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementAdmin],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => String(event.id) } } },
        },
        { provide: Router, useValue: { navigate } },
        {
          provide: EvenementService,
          useValue: {
            loadEvent: () => of(event),
            update: () => throwError(() => new Error('Date invalide')),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementAdmin);
    fixture.detectChanges();
    fixture.componentInstance['eventForm'].patchValue({ time: '21:15' });
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Date invalide',
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows an API error when the edited event no longer exists', async () => {
    const navigate = vi.fn();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementAdmin],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '999' } } },
        },
        { provide: Router, useValue: { navigate } },
        {
          provide: EvenementService,
          useValue: {
            loadEvent: () => throwError(() => new Error('Événement introuvable.')),
            add,
            update,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementAdmin);
    fixture.detectChanges();
    fixture.componentInstance['eventForm'].patchValue({
      name: 'Événement valide',
      date: '2026-12-12',
      time: '18:00',
      duration: 90,
      place: 'Gymnase',
      description: 'Une description suffisamment longue.',
    });
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(fixture.componentInstance['error']()).toBe('Événement introuvable.');
    expect(navigate).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
