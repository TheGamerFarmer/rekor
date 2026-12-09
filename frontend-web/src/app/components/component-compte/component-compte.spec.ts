import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { Subject, of, throwError } from 'rxjs';

import { ComponentCompte } from './component-compte';
import { AuthService } from '../../services/auth.service';
import { UserDetails } from '../../api/model/userDetails';
import { UsersService } from '../../api/api/users.service';
import { HttpErrorResponse } from '@angular/common/http';

describe('ComponentCompte', () => {
  let component: ComponentCompte;
  let fixture: ComponentFixture<ComponentCompte>;
  let getMyProfile: ReturnType<typeof vi.fn>;
  let updateMyProfile: ReturnType<typeof vi.fn>;
  let changeMyPassword: ReturnType<typeof vi.fn>;
  let deleteMyProfile: ReturnType<typeof vi.fn>;
  let logout: ReturnType<typeof vi.fn>;
  const userProfile: UserDetails = {
    id: '1',
    name: 'Dupont',
    firstName: 'Camille',
    email: 'camille@example.com',
    pronoun: UserDetails.PronounEnum.Elle,
    role: UserDetails.RoleEnum.Visiteur,
    phoneNumber: '0612345678',
    birthday: '1995-03-20',
    medicalCertificate: false,
    rightOfPublicity: true,
  };

  beforeEach(async () => {
    getMyProfile = vi.fn().mockReturnValue(of(userProfile));
    updateMyProfile = vi.fn().mockReturnValue(of(null));
    changeMyPassword = vi.fn().mockReturnValue(of(null));
    deleteMyProfile = vi.fn().mockReturnValue(of(null));
    logout = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ComponentCompte],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            logout,
            logoutFromServer: vi.fn(() => of(undefined)),
            logoutInProgress: signal(false),
            isAuthenticated: signal(true),
            sessionId: 1,
          },
        },
        {
          provide: UsersService,
          useValue: { getMyProfile, updateMyProfile, changeMyPassword, deleteMyProfile },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentCompte);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('displays the authenticated profile in all account fields', () => {
    expect(getMyProfile).toHaveBeenCalled();
    expect(component['accountForm'].getRawValue()).toEqual({
      firstName: 'Camille',
      lastName: 'Dupont',
      pronoun: 'Elle',
      email: 'camille@example.com',
      phone: '0612345678',
      birthday: '1995-03-20',
      healthData: false,
      imageRights: true,
    });
    expect((fixture.nativeElement.querySelector('#firstName') as HTMLInputElement).value).toBe(
      'Camille',
    );
    expect((fixture.nativeElement.querySelector('#lastName') as HTMLInputElement).value).toBe(
      'Dupont',
    );
  });

  it('leaves optional profile fields empty when absent', () => {
    const { firstName, phoneNumber, birthday, ...profile } = userProfile;
    expect(firstName && phoneNumber && birthday).toBeTruthy();
    getMyProfile.mockReturnValue(of(profile));
    const optional = TestBed.createComponent(ComponentCompte);
    optional.detectChanges();

    expect(optional.componentInstance['accountForm'].getRawValue()).toMatchObject({
      firstName: '',
      phone: '',
      birthday: '',
    });
    optional.destroy();
  });

  it('groups the account topics into four separate cards', () => {
    component['profileRole'].set(UserDetails.RoleEnum.Adhrent);
    fixture.detectChanges();
    const cards = fixture.nativeElement.querySelectorAll('.account-grid .account-card');

    expect(cards).toHaveLength(4);
    expect(
      Array.from(cards, (card) => (card as HTMLElement).querySelector('h2')?.textContent),
    ).toEqual([
      'Informations personnelles',
      'Supprimer mon compte',
      'Certificat médical',
      'Modifier le mot de passe',
    ]);
    const certificate = fixture.nativeElement.querySelector(
      '[aria-labelledby="certificate-title"]',
    );
    expect(certificate.nextElementSibling.getAttribute('aria-labelledby')).toBe('password-title');
  });

  it('shows the account banner and consent checkboxes below the birthday field', () => {
    const banner = fixture.nativeElement.querySelector('app-component-banner');
    const birthday = fixture.nativeElement.querySelector('#birthday');
    const checkboxes = fixture.nativeElement.querySelectorAll(
      'input[type="checkbox"][formControlName]',
    ) as NodeListOf<HTMLInputElement>;

    expect(banner).not.toBeNull();
    expect(banner.getAttribute('title')).toBe('Mon compte');
    expect(checkboxes).toHaveLength(2);
    expect(
      birthday.compareDocumentPosition(checkboxes[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(checkboxes[0].getAttribute('formControlName')).toBe('healthData');
    expect(checkboxes[1].getAttribute('formControlName')).toBe('imageRights');
    expect(fixture.nativeElement.textContent).toContain(
      'J’accepte que mon certificat médical soit collecté dans le cadre de mon inscription à l’association.',
    );
    expect(fixture.nativeElement.textContent).toContain(
      'J’autorise l’association à utiliser et à diffuser les photos et vidéos sur lesquelles j’apparais, prises dans le cadre de ses activités, sur son site internet et ses supports de communication, selon les modalités précisées dans l’autorisation de droit à l’image.',
    );
  });

  it('allows selecting a certificate and date without pretending to transmit them', () => {
    component['profileRole'].set(UserDetails.RoleEnum.Adhrent);
    fixture.detectChanges();
    const upload = fixture.nativeElement.querySelector('#medical-certificate') as HTMLInputElement;
    const date = fixture.nativeElement.querySelector('#certificate-date') as HTMLInputElement;
    const submit = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Transmettre le certificat'));

    expect(upload.disabled).toBe(false);
    expect(date.type).toBe('date');
    expect(date.disabled).toBe(false);
    date.value = '2026-11-24';
    date.dispatchEvent(new Event('input', { bubbles: true }));
    expect(date.value).toBe('2026-11-24');
    expect(submit?.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('n’est pas encore disponible');
    expect(fixture.nativeElement.textContent).not.toContain('Le certificat n’a pas été transmis.');
  });

  it('requires consent before attempting to transmit a certificate', () => {
    component['profileRole'].set(UserDetails.RoleEnum.Adhrent);
    fixture.detectChanges();
    const submit = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Transmettre le certificat'))!;
    const consent = fixture.nativeElement.querySelector(
      '[formControlName="healthData"]',
    ) as HTMLInputElement;

    submit.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Cochez la case autorisant la collecte',
    );

    consent.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();

    submit.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Le certificat n’a pas été transmis',
    );

    consent.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    submit.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Cochez la case autorisant la collecte',
    );
  });

  it('accepts a certificate dated exactly three years ago and rejects an older date', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 10, 25, 12));
      component['profileRole'].set(UserDetails.RoleEnum.Adhrent);
      fixture.detectChanges();
      const date = fixture.nativeElement.querySelector('#certificate-date') as HTMLInputElement;
      const consent = fixture.nativeElement.querySelector(
        '[formControlName="healthData"]',
      ) as HTMLInputElement;
      const submit = Array.from(
        fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
      ).find((button) => button.textContent?.includes('Transmettre le certificat'))!;
      consent.click();
      expect(date.min).toBe('2023-11-25');

      date.value = '2023-11-24';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      fixture.detectChanges();
      expect(date.getAttribute('aria-invalid')).toBe('true');
      expect(fixture.nativeElement.textContent).toContain(
        'La date du certificat doit être comprise entre aujourd’hui et trois ans auparavant.',
      );
      expect(fixture.nativeElement.textContent).not.toContain('Le certificat n’a pas été transmis');

      date.value = '2023-11-25';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      fixture.detectChanges();
      expect(date.getAttribute('aria-invalid')).toBe('false');
      expect(fixture.nativeElement.textContent).toContain('Le certificat n’a pas été transmis');

      expect(date.max).toBe('2026-11-25');
      date.value = '2026-11-26';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      fixture.detectChanges();
      expect(date.getAttribute('aria-invalid')).toBe('true');
      expect(fixture.nativeElement.textContent).not.toContain('Le certificat n’a pas été transmis');

      date.value = '2026-11-25';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      fixture.detectChanges();
      expect(date.getAttribute('aria-invalid')).toBe('false');
      expect(fixture.nativeElement.textContent).toContain('Le certificat n’a pas été transmis');
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the last day of February for the three-year limit on leap day', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2028, 1, 29, 12));
      component['profileRole'].set(UserDetails.RoleEnum.Adhrent);
      fixture.detectChanges();
      const date = fixture.nativeElement.querySelector('#certificate-date') as HTMLInputElement;
      expect(date.min).toBe('2025-02-28');
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the certificate card for every non-visitor role', () => {
    for (const role of [null, UserDetails.RoleEnum.Visiteur] as const) {
      component['profileRole'].set(role);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#medical-certificate')).toBeNull();
    }

    for (const role of [
      UserDetails.RoleEnum.Adhrent,
      UserDetails.RoleEnum.Capitaine,
      UserDetails.RoleEnum.Entraineur,
      UserDetails.RoleEnum.Administrateur,
    ]) {
      component['profileRole'].set(role);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#medical-certificate')).not.toBeNull();
    }
  });

  it('loads the real profile role and keeps the card hidden until the profile arrives', () => {
    const profile = new Subject<UserDetails>();
    getMyProfile.mockReturnValue(profile);
    const pending = TestBed.createComponent(ComponentCompte);
    pending.detectChanges();
    expect(pending.nativeElement.querySelector('#medical-certificate')).toBeNull();

    profile.next({
      id: '1',
      name: 'Martin',
      email: 'alex@example.com',
      pronoun: UserDetails.PronounEnum.Iel,
      role: UserDetails.RoleEnum.Adhrent,
      medicalCertificate: false,
      rightOfPublicity: false,
    });
    pending.detectChanges();
    expect(pending.nativeElement.querySelector('#medical-certificate')).not.toBeNull();
    pending.destroy();
  });

  it('loads the saved certificate consent from the profile', () => {
    getMyProfile.mockReturnValue(
      of({ ...userProfile, role: UserDetails.RoleEnum.Adhrent, medicalCertificate: true }),
    );
    const saved = TestBed.createComponent(ComponentCompte);
    saved.detectChanges();

    const consent = saved.nativeElement.querySelector(
      '[formControlName="healthData"]',
    ) as HTMLInputElement;
    expect(consent.checked).toBe(true);
    saved.destroy();
  });

  it('does not overwrite a consent change made while the profile is loading', () => {
    const profile = new Subject<UserDetails>();
    getMyProfile.mockReturnValue(profile);
    const pending = TestBed.createComponent(ComponentCompte);
    pending.detectChanges();
    const consent = pending.nativeElement.querySelector(
      '[formControlName="healthData"]',
    ) as HTMLInputElement;
    consent.click();

    profile.next({
      id: '1',
      name: 'Martin',
      email: 'alex@example.com',
      pronoun: UserDetails.PronounEnum.Iel,
      role: UserDetails.RoleEnum.Adhrent,
      medicalCertificate: false,
      rightOfPublicity: false,
    });
    pending.detectChanges();
    expect(consent.checked).toBe(true);
    pending.destroy();
  });

  it('preserves edited fields when a profile arrives', () => {
    const profile = new Subject<UserDetails>();
    getMyProfile.mockReturnValue(profile);
    const pending = TestBed.createComponent(ComponentCompte);
    pending.detectChanges();
    const firstName = pending.nativeElement.querySelector('#firstName') as HTMLInputElement;
    firstName.value = 'Noémie';
    firstName.dispatchEvent(new Event('input', { bubbles: true }));

    profile.next(userProfile);
    pending.detectChanges();
    expect(firstName.value).toBe('Noémie');
    expect((pending.nativeElement.querySelector('#lastName') as HTMLInputElement).value).toBe(
      'Dupont',
    );
    pending.destroy();
  });

  it('does not display a response from a previous session', () => {
    const auth = TestBed.inject(AuthService);
    const profile = new Subject<UserDetails>();
    getMyProfile.mockReturnValue(profile);
    const pending = TestBed.createComponent(ComponentCompte);
    pending.detectChanges();
    auth.isAuthenticated.set(false);

    profile.next(userProfile);
    pending.detectChanges();
    expect((pending.nativeElement.querySelector('#firstName') as HTMLInputElement).value).toBe('');
    expect(pending.componentInstance['profileRole']()).toBeNull();
    pending.destroy();
  });

  it('reports when no user is signed in', () => {
    TestBed.inject(AuthService).isAuthenticated.set(false);
    getMyProfile.mockClear();
    const anonymous = TestBed.createComponent(ComponentCompte);
    anonymous.detectChanges();

    expect(getMyProfile).not.toHaveBeenCalled();
    expect(anonymous.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Connectez-vous pour consulter votre profil',
    );
    anonymous.destroy();
  });

  it('reports a profile loading error without showing the certificate', () => {
    getMyProfile.mockReturnValue(throwError(() => new Error('Profil indisponible')));
    const failed = TestBed.createComponent(ComponentCompte);
    failed.detectChanges();
    expect(failed.nativeElement.querySelector('#medical-certificate')).toBeNull();
    expect(failed.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Impossible de charger votre profil',
    );
    failed.destroy();
  });

  it('saves valid account information', async () => {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Vos informations ont été enregistrées.');
    expect(updateMyProfile).toHaveBeenCalledWith({
      firstName: 'Camille',
      name: 'Dupont',
      email: 'camille@example.com',
      pronoun: 'Elle',
      phoneNumber: '0612345678',
      birthday: '1995-03-20',
      medicalCertificate: false,
      rightOfPublicity: true,
    });
  });

  it('handles ISO birthdays and optional values when saving', () => {
    getMyProfile.mockReturnValue(of({ ...userProfile, birthday: '1995-03-20T00:00:00.000Z' }));
    const iso = TestBed.createComponent(ComponentCompte);
    iso.detectChanges();
    expect((iso.nativeElement.querySelector('#birthday') as HTMLInputElement).value).toBe(
      '1995-03-20',
    );
    iso.componentInstance['accountForm'].controls.phone.setValue('');
    iso.componentInstance['save']();
    expect(updateMyProfile).toHaveBeenCalledWith(
      expect.objectContaining({ birthday: '1995-03-20', phoneNumber: '' }),
    );
    iso.destroy();
  });

  it('does not falsely report removing a saved birthday', () => {
    component['accountForm'].controls.birthday.setValue('');
    component['save']();
    fixture.detectChanges();
    expect(updateMyProfile).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('La suppression de la date de naissance');
  });

  it('omits an absent birthday when saving', () => {
    getMyProfile.mockReturnValue(of({ ...userProfile, birthday: undefined }));
    const optional = TestBed.createComponent(ComponentCompte);
    optional.detectChanges();
    optional.componentInstance['save']();
    expect(updateMyProfile).toHaveBeenCalledWith(
      expect.not.objectContaining({ birthday: expect.anything() }),
    );
    optional.destroy();
  });

  it('waits for profile saving, prevents duplicates and reports failure', () => {
    const request = new Subject<null>();
    updateMyProfile.mockReturnValue(request);
    component['save']();
    component['save']();
    fixture.detectChanges();
    expect(updateMyProfile).toHaveBeenCalledTimes(1);
    expect(
      (fixture.nativeElement.querySelector('.account-fields') as HTMLFieldSetElement).disabled,
    ).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain(
      'Vos informations ont été enregistrées.',
    );
    request.error(new Error('Unavailable'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Impossible d’enregistrer vos informations',
    );
    expect(
      (fixture.nativeElement.querySelector('.account-fields') as HTMLFieldSetElement).disabled,
    ).toBe(false);
  });

  it('hides the saved message after a later edit', () => {
    component['save']();
    component['accountForm'].controls.firstName.setValue('Nouveau prénom');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain(
      'Vos informations ont été enregistrées.',
    );
  });

  it('shows account validation errors when submitted with invalid information', async () => {
    const fields: Record<string, string> = {
      firstName: '',
      lastName: '',
      email: 'email-invalide',
      phone: '',
    };

    for (const [name, value] of Object.entries(fields)) {
      const input = fixture.nativeElement.querySelector(
        `[formControlName="${name}"]`,
      ) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.field .error').length).toBe(3);
    expect(updateMyProfile).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain(
      'Vos informations ont été enregistrées.',
    );
  });

  it('validates and changes the password', async () => {
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const passwordFields: Record<string, string> = {
      currentPassword: 'ancien-mot-de-passe',
      newPassword: 'nouveau-mot-de-passe',
      confirmPassword: 'nouveau-mot-de-passe',
    };

    for (const [name, value] of Object.entries(passwordFields)) {
      const input = fixture.nativeElement.querySelector(
        `[formControlName="${name}"]`,
      ) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    fixture.nativeElement.querySelectorAll('form')[1].dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(changeMyPassword).toHaveBeenCalledWith({
      old_password: 'ancien-mot-de-passe',
      new_password: 'nouveau-mot-de-passe',
    });
    expect(logout).toHaveBeenCalledOnce();
    expect(navigateSpy).toHaveBeenCalledWith(['/connexion'], { state: { passwordChanged: true } });
    expect(component['passwordForm'].getRawValue().currentPassword).toBe('');
  });

  it('reports an incorrect current password without logging out', () => {
    changeMyPassword.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    component['passwordForm'].setValue({
      currentPassword: 'incorrect',
      newPassword: 'nouveau-mot-de-passe',
      confirmPassword: 'nouveau-mot-de-passe',
    });
    component['changePassword']();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Mot de passe actuel incorrect');
    expect(logout).not.toHaveBeenCalled();
  });

  it('does not repeat a password change while it is in flight', () => {
    const request = new Subject<null>();
    changeMyPassword.mockReturnValue(request);
    component['passwordForm'].setValue({
      currentPassword: 'ancien-mot-de-passe',
      newPassword: 'nouveau-mot-de-passe',
      confirmPassword: 'nouveau-mot-de-passe',
    });
    component['changePassword']();
    component['changePassword']();
    expect(changeMyPassword).toHaveBeenCalledOnce();
    expect(logout).not.toHaveBeenCalled();
    request.error(new Error('Unavailable'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Impossible de modifier votre mot de passe',
    );
    expect(logout).not.toHaveBeenCalled();
  });

  it('shows password errors when the new passwords do not match', async () => {
    const passwordFields: Record<string, string> = {
      currentPassword: '',
      newPassword: 'court',
      confirmPassword: 'different',
    };

    for (const [name, value] of Object.entries(passwordFields)) {
      const input = fixture.nativeElement.querySelector(
        `[formControlName="${name}"]`,
      ) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    fixture.nativeElement.querySelectorAll('form')[1].dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Les mots de passe ne correspondent pas.');
    expect(changeMyPassword).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Votre mot de passe a été modifié.');
  });

  it('deletes the account only after confirmation', () => {
    const request = new Subject<null>();
    deleteMyProfile.mockReturnValue(request);
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const deleteButton = fixture.nativeElement.querySelector(
      '.delete-button button',
    ) as HTMLButtonElement;
    const confirmation = fixture.nativeElement.querySelector(
      '.account-danger input[type="checkbox"]',
    ) as HTMLInputElement;

    expect(deleteButton.disabled).toBe(true);
    confirmation.click();
    fixture.detectChanges();
    expect(deleteButton.disabled).toBe(false);

    deleteButton.click();
    fixture.detectChanges();

    expect(deleteButton.disabled).toBe(true);
    expect(deleteMyProfile).toHaveBeenCalledOnce();
    expect(logout).not.toHaveBeenCalled();
    request.next(null);
    request.complete();
    expect(logout).toHaveBeenCalledOnce();
    expect(navigateSpy).toHaveBeenCalledWith(['/connexion'], { state: { accountDeleted: true } });
  });

  it('reports an unsuccessful deletion and keeps the session', () => {
    deleteMyProfile.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    component['deleteConfirmed'].set(true);
    component['deleteAccount']();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Le dernier administrateur');
    expect(logout).not.toHaveBeenCalled();
    expect(component['deleteConfirmed']()).toBe(true);
  });

  it('does not log out a new session when an old deletion completes', () => {
    const request = new Subject<null>();
    deleteMyProfile.mockReturnValue(request);
    component['deleteConfirmed'].set(true);
    component['deleteAccount']();
    Object.defineProperty(TestBed.inject(AuthService), 'sessionId', { value: 2 });
    request.next(null);
    request.complete();
    expect(logout).not.toHaveBeenCalled();
  });

  it('shows pronoun validation error when touched and empty', () => {
    const pronounControl = component['accountForm'].controls.pronoun;
    pronounControl.setValue(null);
    pronounControl.markAsTouched();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sélectionnez votre pronom.');
  });

  it('shows error when new password confirmation is empty after interaction', () => {
    const confirmPassword = fixture.nativeElement.querySelector(
      '#confirmPassword',
    ) as HTMLInputElement;
    confirmPassword.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Confirmez votre nouveau mot de passe.');
  });

  it('does not delete account when called without confirmation', () => {
    component['deleteAccount']();

    expect(deleteMyProfile).not.toHaveBeenCalled();
  });

  it('navigates to the home page when logging out', async () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    (fixture.nativeElement.querySelector('.logout-button button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith(['/accueil']);
  });

  it('displays a server logout error without navigating', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(TestBed.inject(AuthService), 'logoutFromServer').mockReturnValue(
      throwError(() => new Error('Unavailable')),
    );
    (fixture.nativeElement.querySelector('.logout-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Impossible de révoquer votre session');
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
