import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApi } from '../../api';
import { UserDetails } from '../../api/model/userDetails';
import { AuthService } from '../../services/auth.service';
import { authInterceptor } from '../../services/auth.interceptor';
import { ComponentAdherentsAdmin } from './component-adherents-admin';

describe('ComponentAdherentsAdmin', () => {
  let http: HttpTestingController;
  const me = {
    id: 'admin',
    firstName: 'Ada',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'Administrateur',
    pronoun: 'Elle',
    medicalCertificate: false,
    rightOfPublicity: true,
  };
  const member: UserDetails = {
    id: 'member',
    firstName: 'Camille',
    name: 'Dupont',
    email: 'camille@example.com',
    role: 'Visiteur',
    pronoun: 'Iel',
    phoneNumber: '0600000000',
    birthday: '1995-03-20T00:00:00.000Z',
    medicalCertificate: true,
    rightOfPublicity: false,
  };
  const roles = ['Administrateur', 'Entraineur', 'Capitaine', 'Adhérent', 'Visiteur'];

  beforeEach(() => {
    localStorage.setItem('rekor-access-token', 'access-token');
    localStorage.setItem('rekor-refresh-token', 'refresh-token');
    TestBed.configureTestingModule({
      imports: [ComponentAdherentsAdmin],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideApi({
          basePath: '/api',
          accessToken: () => localStorage.getItem('rekor-access-token') ?? '',
        }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('rekor-access-token');
    localStorage.removeItem('rekor-refresh-token');
  });

  function load() {
    const fixture = TestBed.createComponent(ComponentAdherentsAdmin);
    const list = http.expectOne('/api/users');
    expect(list.request.method).toBe('GET');
    list.flush([
      { id: me.id, name: me.name, firstName: me.firstName, email: me.email },
      { id: member.id, name: member.name, firstName: member.firstName, email: member.email },
    ]);
    const roleRequest = http.expectOne('/api/users/roles');
    expect(roleRequest.request.headers.get('Authorization')).toBe('Bearer access-token');
    roleRequest.flush(roles);
    http.expectOne('/api/users/me').flush(me);
    fixture.detectChanges();
    return fixture;
  }

  function loaded() {
    const fixture = load();
    http.expectOne('/api/users/member').flush(member);
    fixture.detectChanges();
    return fixture;
  }

  it('loads real profiles and roles without showing browser fixtures', () => {
    const fixture = loaded();
    expect(fixture.nativeElement.textContent).toContain('Camille Dupont');
    expect(fixture.nativeElement.textContent).toContain('Visiteur');
    expect(fixture.nativeElement.textContent).toContain('Ada Admin');
    expect(fixture.nativeElement.textContent).not.toContain('Alex Martin');
    expect(fixture.nativeElement.querySelector('.current-account-badge')?.textContent.trim()).toBe(
      'Votre compte',
    );
    expect(fixture.nativeElement.querySelector('[aria-label="Modifier Ada Admin"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Modifier Camille Dupont"]'),
    ).not.toBeNull();
  });

  it('displays contact details, pronoun and birth date on separate lines', () => {
    const fixture = loaded();
    const information = fixture.nativeElement.querySelectorAll(
      '.member-information',
    )[1] as HTMLElement;
    const contact = information.querySelector('.member-contact') as HTMLElement;
    const links = contact.querySelectorAll('a');
    const details = information.querySelectorAll(':scope > p');

    expect(links).toHaveLength(2);
    expect(links[0].textContent?.trim()).toBe(member.email);
    expect(links[1].textContent?.trim()).toBe(member.phoneNumber);
    expect(details[0].textContent?.trim()).toBe(member.pronoun);
    expect(details[1].textContent?.trim()).toBe('Né·e le 20/03/1995');
  });

  it('keeps actions visible without unavailable notices and removes entries after confirmation', () => {
    const fixture = loaded();
    const filters = fixture.nativeElement.querySelectorAll(
      '.registration-filters app-button:not(.registration-refresh) button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(filters).toHaveLength(4);
    expect(Array.from(filters).every((button) => button.disabled)).toBe(true);
    const actions = fixture.nativeElement.querySelectorAll(
      '.registration-actions',
    )[1] as HTMLElement;
    const refuseButton = actions.querySelector(
      '[aria-label="Refuser l’inscription de Camille Dupont"]',
    ) as HTMLButtonElement;
    expect(refuseButton.disabled).toBe(true);
    expect(actions.querySelector('[aria-label="Valider Camille Dupont"]')).not.toBeNull();
    expect(actions.querySelector('.future-payment')).toBeNull();
    const payment = fixture.nativeElement.querySelector('.future-payment') as HTMLFieldSetElement;
    expect(payment.disabled).toBe(true);
    expect(payment.parentElement).not.toBe(actions);
    refuseButton.click();
    http.expectNone('/api/users/member');
    http.expectNone('/api/users/member/validate');
    expect(fixture.nativeElement.textContent).toContain('Camille Dupont');
    expect(fixture.nativeElement.textContent).not.toContain('bientôt disponible');
    expect(fixture.nativeElement.textContent).not.toContain('pas encore disponible');

    const removeButton = fixture.nativeElement.querySelector(
      '[aria-label="Retirer Camille Dupont de la liste"]',
    ) as HTMLButtonElement;
    expect(removeButton.disabled).toBe(false);
    expect(removeButton.querySelector('img')?.getAttribute('src')).toBe('/icons/corbeille.png');
    const editButton = fixture.nativeElement.querySelector(
      '[aria-label="Modifier Camille Dupont"]',
    ) as HTMLButtonElement;
    expect(editButton.querySelector('img')?.getAttribute('src')).toBe('/icons/crayon.png');
    expect(editButton.closest('.member-actions')?.previousElementSibling).toBe(actions);
    expect(
      fixture.nativeElement.querySelector('.current-account-badge')?.closest('.member-actions'),
    ).not.toBeNull();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    removeButton.click();
    expect(confirm).toHaveBeenCalledWith(
      'Retirer Camille Dupont de cette liste ? Le compte ne sera pas supprimé et réapparaîtra à l’actualisation.',
    );
    expect(fixture.nativeElement.textContent).toContain('Camille Dupont');
    http.expectNone('/api/users/member');
    confirm.mockRestore();
  });

  it('removes a member from the current list after confirmation without calling the backend', () => {
    const fixture = loaded();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Retirer Camille Dupont de la liste"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain(
      'Camille Dupont a été retiré de la liste. Le compte est toujours actif.',
    );
    expect(
      fixture.nativeElement.querySelector('[aria-label="Retirer Camille Dupont de la liste"]'),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Modifier Camille Dupont"]'),
    ).toBeNull();
    http.expectNone('/api/users/member');

    fixture.componentInstance['loadMembers']();
    http.expectOne('/api/users').flush([
      { id: me.id, name: me.name, firstName: me.firstName, email: me.email },
      { id: member.id, name: member.name, firstName: member.firstName, email: member.email },
    ]);
    http.expectOne('/api/users/roles').flush(roles);
    http.expectOne('/api/users/me').flush(me);
    http.expectOne('/api/users/member').flush(member);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Camille Dupont');
    confirm.mockRestore();
  });

  it('saves the selected backend role and profile only after a successful response', () => {
    const fixture = loaded();
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Modifier Camille Dupont"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    const role = fixture.nativeElement.querySelector('#role') as HTMLSelectElement;
    expect(Array.from(role.options).map((option) => option.value)).toEqual(
      expect.arrayContaining(roles),
    );
    role.value = 'Entraineur';
    role.dispatchEvent(new Event('change'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    const request = http.expectOne('/api/users/member');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(request.request.body).toEqual({
      name: 'Dupont',
      firstName: 'Camille',
      email: 'camille@example.com',
      phoneNumber: '0600000000',
      birthday: '1995-03-20',
      pronoun: 'Iel',
      role: 'Entraineur',
    });
    expect(fixture.nativeElement.textContent).not.toContain(
      'Le profil et le rôle ont été enregistrés.',
    );
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Le profil et le rôle ont été enregistrés.',
    );
    expect(fixture.nativeElement.querySelector('.member-roles')?.textContent).toContain(
      'Administrateur',
    );
    expect(fixture.nativeElement.textContent).toContain('Entraineur');
    expect(fixture.nativeElement.querySelector('[aria-label="Valider Camille Dupont"]')).toBeNull();
  });

  it('keeps the form and previous role on save error', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    fixture.componentInstance['memberForm'].controls.role.setValue('Capitaine');
    fixture.componentInstance['save']();
    http
      .expectOne('/api/users/member')
      .flush({ message: 'Accès interdit' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cette opération n’est pas autorisée');
    expect(fixture.nativeElement.querySelector('#role')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Visiteur');
  });

  it('validates a visitor through the backend and updates the displayed role', () => {
    const fixture = loaded();
    fixture.componentInstance['validate'](member);
    fixture.componentInstance['validate'](member);
    const request = http.expectOne('/api/users/member/validate');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'L’utilisateur a été validé comme adhérent.',
    );
    expect(fixture.nativeElement.textContent).toContain('Adhérent');
  });

  it('reports a validation failure without changing the displayed role', () => {
    const fixture = loaded();
    fixture.componentInstance['validate'](member);
    http
      .expectOne('/api/users/member/validate')
      .flush({ message: 'Utilisateur déjà validé' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Impossible d’enregistrer cette modification',
    );
    expect(fixture.nativeElement.textContent).toContain('Visiteur');
  });

  it('allows a role change for an account with no optional first name or birthday', () => {
    const fixture = load();
    const { firstName, birthday, ...details } = member;
    expect(firstName && birthday).toBeTruthy();
    http.expectOne('/api/users/member').flush(details);
    fixture.componentInstance['startEdit'](details);
    fixture.componentInstance['memberForm'].controls.role.setValue('Adhérent');
    fixture.componentInstance['save']();
    const request = http.expectOne('/api/users/member');
    expect(request.request.body).not.toHaveProperty('firstName');
    expect(request.request.body).not.toHaveProperty('birthday');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('reports an individual profile error and permits retry', () => {
    const fixture = load();
    http
      .expectOne('/api/users/member')
      .flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Impossible de charger le profil et le rôle',
    );
    fixture.componentInstance['loadMembers']();
    http.expectOne('/api/users').flush([{ id: member.id, name: member.name, email: member.email }]);
    http.expectOne('/api/users/roles').flush(roles);
    http.expectOne('/api/users/me').flush(me);
    http.expectOne('/api/users/member').flush(member);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Visiteur');
  });

  it('reports list and role loading errors without displaying fake members', () => {
    const fixture = TestBed.createComponent(ComponentAdherentsAdmin);
    const rolesRequest = http.expectOne('/api/users/roles');
    const profileRequest = http.expectOne('/api/users/me');
    http.expectOne('/api/users').flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    expect(rolesRequest.cancelled).toBe(true);
    expect(profileRequest.cancelled).toBe(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Impossible de charger les adhérents et les rôles',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Alex Martin');
  });

  it('does not send an unsupported birthday removal', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    fixture.componentInstance['memberForm'].controls.birthday.setValue('');
    fixture.componentInstance['save']();
    fixture.detectChanges();
    http.expectNone('/api/users/member');
    expect(fixture.nativeElement.textContent).toContain('La suppression de la date de naissance');
  });

  it('ignores a response after changing session', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    fixture.componentInstance['save']();
    const request = http.expectOne('/api/users/member');
    TestBed.inject(AuthService).logout();
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain(
      'Le profil et le rôle ont été enregistrés.',
    );
  });

  it('refreshes members through the refresh button', () => {
    const fixture = loaded();
    const refresh = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Actualiser'));
    expect(refresh).toBeDefined();
    expect(refresh?.classList.contains('button-primary')).toBe(true);
    expect(refresh?.closest('.registration-filters')).not.toBeNull();
    refresh!.click();
    http.expectOne('/api/users').flush([]);
    http.expectOne('/api/users/roles').flush(roles);
    http.expectOne('/api/users/me').flush(me);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucun utilisateur trouvé.');
  });

  it('shows validation errors and cancels editing through the form', () => {
    const fixture = loaded();
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Modifier Camille Dupont"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    const form = fixture.componentInstance['memberForm'];
    form.controls.name.setValue('');
    form.controls.email.setValue('invalid');
    form.controls.role.setValue(null);
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Le nom est obligatoire.');
    expect(fixture.nativeElement.textContent).toContain('Saisissez une adresse e-mail valide.');
    expect(fixture.nativeElement.textContent).toContain('Sélectionnez un rôle valide.');
    http.expectNone('/api/users/member');
    const cancel = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Annuler'));
    expect(cancel).toBeDefined();
    cancel!.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('validates a visitor through the button and closes the open form', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Valider Camille Dupont"]',
      ) as HTMLButtonElement
    ).click();
    http
      .expectOne('/api/users/member/validate')
      .flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'L’utilisateur a été validé comme adhérent.',
    );
  });

  it('rejects unsupported first-name removal and roles absent from the server list', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    const form = fixture.componentInstance['memberForm'];
    form.controls.firstName.setValue('');
    fixture.componentInstance['save']();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('La suppression du prénom');
    form.controls.firstName.setValue('Camille');
    fixture.componentInstance['roles'].set(['Visiteur']);
    form.controls.role.setValue('Capitaine');
    fixture.componentInstance['save']();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sélectionnez un rôle valide.');
    http.expectNone('/api/users/member');
  });

  it.each([{ serverRoles: [] }, { serverRoles: ['Rôle inconnu'] }])(
    'rejects incompatible role lists: $serverRoles',
    ({ serverRoles }) => {
      const fixture = TestBed.createComponent(ComponentAdherentsAdmin);
      http.expectOne('/api/users').flush([]);
      http.expectOne('/api/users/roles').flush(serverRoles);
      http.expectOne('/api/users/me').flush(me);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'La liste des rôles reçue du serveur est incompatible.',
      );
    },
  );

  it('does not reload or close the form while a save is pending', () => {
    const fixture = loaded();
    fixture.componentInstance['startEdit'](member);
    fixture.componentInstance['save']();
    const request = http.expectOne('/api/users/member');
    fixture.componentInstance['loadMembers']();
    fixture.componentInstance['closeForm']();
    http.expectNone('/api/users');
    expect(fixture.componentInstance['editingId']()).toBe(member.id);
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});
