import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideApi } from '../../api';
import { authInterceptor } from '../../services/auth.interceptor';
import { ComponentCompte } from './component-compte';

describe('ComponentCompte API', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('rekor-access-token', 'access-token');
    localStorage.setItem('rekor-refresh-token', 'refresh-token');
    TestBed.configureTestingModule({
      imports: [ComponentCompte],
      providers: [
        provideRouter([]),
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

  function createAccount() {
    const fixture = TestBed.createComponent(ComponentCompte);
    const request = http.expectOne('/api/users/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    request.flush({
      id: '1',
      name: 'Dupont',
      firstName: 'Camille',
      email: 'camille@example.com',
      pronoun: 'Elle',
      role: 'Visiteur',
      birthday: '1995-03-20T00:00:00.000Z',
      medicalCertificate: false,
      rightOfPublicity: true,
    });
    fixture.detectChanges();
    return fixture;
  }

  it('sends authenticated profile changes using the backend contract', () => {
    const fixture = createAccount();
    fixture.componentInstance['save']();
    const request = http.expectOne('/api/users/me');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(request.request.body).toEqual({
      name: 'Dupont',
      firstName: 'Camille',
      email: 'camille@example.com',
      pronoun: 'Elle',
      phoneNumber: '',
      birthday: '1995-03-20',
      medicalCertificate: false,
      rightOfPublicity: true,
    });
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Vos informations ont été enregistrées.');
  });

  it('sends the password and clears both tokens only on success', () => {
    const fixture = createAccount();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance['passwordForm'].setValue({
      currentPassword: 'ancien-mot-de-passe',
      newPassword: 'nouveau-mot-de-passe',
      confirmPassword: 'nouveau-mot-de-passe',
    });
    fixture.componentInstance['changePassword']();
    const request = http.expectOne('/api/users/me/password');
    expect(request.request.method).toBe('PUT');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(request.request.body).toEqual({
      old_password: 'ancien-mot-de-passe',
      new_password: 'nouveau-mot-de-passe',
    });
    expect(localStorage.getItem('rekor-refresh-token')).toBe('refresh-token');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(localStorage.getItem('rekor-access-token')).toBeNull();
    expect(localStorage.getItem('rekor-refresh-token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/connexion'], { state: { passwordChanged: true } });
  });

  it('deletes the authenticated account and clears both tokens on success', () => {
    const fixture = createAccount();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance['deleteConfirmed'].set(true);
    fixture.componentInstance['deleteAccount']();
    const request = http.expectOne('/api/users/me');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(localStorage.getItem('rekor-refresh-token')).toBe('refresh-token');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(localStorage.getItem('rekor-access-token')).toBeNull();
    expect(localStorage.getItem('rekor-refresh-token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/connexion'], { state: { accountDeleted: true } });
  });
});
