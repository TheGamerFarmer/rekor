import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentConnexion } from './component-connexion';
import { Navigation, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AssociationsService } from '../../api/api/associations.service';

describe('ComponentConnexion', () => {
  let component: ComponentConnexion;
  let fixture: ComponentFixture<ComponentConnexion>;
  let login: ReturnType<typeof vi.fn>;
  let listAssociations: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    login = vi.fn(() => of(undefined));
    listAssociations = vi
      .fn()
      .mockReturnValue(of([{ _id: '1', name: 'Gières Volley-Ball', address: 'Gières' }]));
    await TestBed.configureTestingModule({
      imports: [ComponentConnexion],
      providers: [
        provideRouter([{ path: 'compte', redirectTo: '' }]),
        {
          provide: AuthService,
          useValue: { login },
        },
        { provide: AssociationsService, useValue: { listAssociations } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentConnexion);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['loginForm'].getRawValue().associationName).toBe('Gières Volley-Ball');
  });

  it('submits the association selected from the backend list', () => {
    listAssociations.mockReturnValue(
      of([
        { _id: '1', name: 'Club A', address: 'A' },
        { _id: '2', name: 'Club B', address: 'B' },
      ]),
    );
    fixture.destroy();
    fixture = TestBed.createComponent(ComponentConnexion);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('#associationName') as HTMLSelectElement;
    expect(select.value).toBe('');
    select.value = 'Club B';
    select.dispatchEvent(new Event('change'));
    fixture.componentInstance['loginForm'].patchValue({
      email: 'user@example.com',
      password: 'motdepasse',
    });
    fixture.componentInstance['submit']();
    expect(login).toHaveBeenCalledWith({
      associationName: 'Club B',
      email: 'user@example.com',
      password: 'motdepasse',
    });
  });

  it('reports an association loading error and allows retry', () => {
    listAssociations.mockReturnValueOnce(throwError(() => new Error('unavailable')));
    fixture.destroy();
    fixture = TestBed.createComponent(ComponentConnexion);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les associations');
    fixture.componentInstance['loginForm'].patchValue({
      email: 'user@example.com',
      password: 'motdepasse',
    });
    fixture.componentInstance['submit']();
    expect(login).not.toHaveBeenCalled();
    listAssociations.mockReturnValue(of([{ _id: '1', name: 'Club', address: '' }]));
    fixture.nativeElement.querySelector('app-association-select button').click();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('#associationName') as HTMLSelectElement).value,
    ).toBe('Club');
  });

  it('does not submit when the backend returns no associations', () => {
    listAssociations.mockReturnValue(of([]));
    fixture.destroy();
    fixture = TestBed.createComponent(ComponentConnexion);
    fixture.detectChanges();
    fixture.componentInstance['loginForm'].patchValue({
      associationName: 'Inventée',
      email: 'user@example.com',
      password: 'motdepasse',
    });
    fixture.componentInstance['submit']();
    expect(login).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Aucune association disponible');
  });

  it('shows a success message after navigating from a successful registration', () => {
    const router = TestBed.inject(Router);
    const url = router.createUrlTree([]);
    const navigation = {
      id: 1,
      initialUrl: url,
      extractedUrl: url,
      trigger: 'imperative',
      extras: { state: { registrationSuccess: true } },
      previousNavigation: null,
      abort: vi.fn(),
    } satisfies Navigation;
    vi.spyOn(router, 'getCurrentNavigation').mockReturnValue(navigation);

    fixture.destroy();
    fixture = TestBed.createComponent(ComponentConnexion);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Votre inscription a bien été prise en compte.',
    );
  });

  it.each([
    ['passwordChanged', 'Votre mot de passe a été modifié. Reconnectez-vous'],
    ['accountDeleted', 'Votre compte a été supprimé.'],
  ])('shows a confirmation for %s', (state, message) => {
    const router = TestBed.inject(Router);
    const url = router.createUrlTree([]);
    const navigation = {
      id: 1,
      initialUrl: url,
      extractedUrl: url,
      trigger: 'imperative',
      extras: { state: { [state]: true } },
      previousNavigation: null,
      abort: vi.fn(),
    } satisfies Navigation;
    vi.spyOn(router, 'getCurrentNavigation').mockReturnValue(navigation);

    fixture.destroy();
    fixture = TestBed.createComponent(ComponentConnexion);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(message);
  });

  it('shows email validation and submits valid credentials', async () => {
    const email = fixture.nativeElement.querySelector('#email') as HTMLInputElement;
    email.value = 'invalid-email';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#email-error')).not.toBeNull();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();

    email.value = 'joueur@example.com';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    password.value = 'motdepasse';
    password.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'joueur@example.com',
        password: 'motdepasse',
      }),
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({ associationName: 'Gières Volley-Ball' }),
    );
  });

  it('toggles password visibility', () => {
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    const toggle = fixture.nativeElement.querySelector(
      '.password-toggle button',
    ) as HTMLButtonElement;

    expect(password.type).toBe('password');
    toggle.click();
    fixture.detectChanges();

    expect(password.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Masquer le mot de passe');

    toggle.click();
    fixture.detectChanges();
    expect(password.type).toBe('password');
  });

  it.each([
    [401, 'E-mail ou mot de passe incorrect.'],
    [404, 'Cette association n’est plus disponible. Veuillez réessayer.'],
    [429, 'Trop de tentatives de connexion. Veuillez réessayer plus tard.'],
    [0, 'Impossible de se connecter au serveur. Veuillez réessayer.'],
    [500, 'Impossible de se connecter au serveur. Veuillez réessayer.'],
    [503, 'Impossible de se connecter au serveur. Veuillez réessayer.'],
  ])('shows the appropriate error when authentication returns %s', (status, message) => {
    login.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
    const email = fixture.nativeElement.querySelector('#email') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    email.value = 'joueur@example.com';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    password.value = 'motdepasse';
    password.dispatchEvent(new Event('input', { bubbles: true }));

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(message);
  });

  it('shows a generic connection error for unexpected failures and clears it on retry', () => {
    login.mockReturnValueOnce(throwError(() => new Error('unexpected error')));
    component['loginForm'].patchValue({ email: 'joueur@example.com', password: 'motdepasse' });

    component['submit']();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de se connecter au serveur. Veuillez réessayer.',
    );

    component['submit']();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
