import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideApi } from '../api';
import { AuthService } from './auth.service';
import { UserDetails } from '../api/model/userDetails';

describe('AuthService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(), provideHttpClientTesting(), provideApi('/api')],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  it('posts credentials to the backend login endpoint and stores the returned token', () => {
    const service = TestBed.inject(AuthService);

    expect(service.isAuthenticated()).toBe(false);
    service
      .login({
        email: 'joueur@example.com',
        password: 'motdepasse',
        associationName: 'Gières Volley-Ball',
      })
      .subscribe();

    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'joueur@example.com',
      password: 'motdepasse',
      associationName: 'Gières Volley-Ball',
    });

    request.flush({ access_token: 'token-123', refresh_token: 'refresh-123' });
    http.expectOne('/api/users/me').flush({
      id: '1',
      name: 'Martin',
      email: 'joueur@example.com',
      pronoun: UserDetails.PronounEnum.Il,
      role: UserDetails.RoleEnum.Administrateur,
    });

    expect(localStorage.getItem('rekor-access-token')).toBe('token-123');
    expect(localStorage.getItem('rekor-refresh-token')).toBe('refresh-123');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.role()).toBe(UserDetails.RoleEnum.Administrateur);
    service.loadRole().subscribe((role) => {
      expect(role).toBe(UserDetails.RoleEnum.Administrateur);
    });
  });

  it('rejects role loading when no user is authenticated', async () => {
    const service = TestBed.inject(AuthService);

    await expect(firstValueFrom(service.loadRole())).rejects.toThrow(
      'Une session est nécessaire pour charger le rôle.',
    );
  });

  it('refreshes a cached role when requested and clears it on a loading error', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    const service = TestBed.inject(AuthService);
    service.loadRole().subscribe();
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Administrateur });
    expect(service.role()).toBe(UserDetails.RoleEnum.Administrateur);

    service.loadRole(true).subscribe();
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Adhrent });
    expect(service.role()).toBe(UserDetails.RoleEnum.Adhrent);

    service.loadRole(true).subscribe({ error: vi.fn() });
    http
      .expectOne('/api/users/me')
      .flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    expect(service.role()).toBeNull();
    expect(service.roleLoadError()).toBe(true);
  });

  it('renews a token when its role no longer matches the profile', () => {
    const oldToken = `header.${btoa(JSON.stringify({ role: 'Visiteur' }))}.signature`;
    localStorage.setItem('rekor-access-token', oldToken);
    localStorage.setItem('rekor-refresh-token', 'refresh-123');
    const service = TestBed.inject(AuthService);
    service.loadRole().subscribe();
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Adhrent });
    expect(service.role()).toBeNull();
    http.expectOne('/api/auth/refresh').flush({
      access_token: 'updated-token',
      refresh_token: 'updated-refresh',
    });
    expect(service.role()).toBe(UserDetails.RoleEnum.Adhrent);
    expect(localStorage.getItem('rekor-access-token')).toBe('updated-token');
  });

  it('does not grant a changed role when token renewal fails', () => {
    const oldToken = `header.${btoa(JSON.stringify({ role: 'Visiteur' }))}.signature`;
    localStorage.setItem('rekor-access-token', oldToken);
    localStorage.setItem('rekor-refresh-token', 'refresh-123');
    const service = TestBed.inject(AuthService);
    const error = vi.fn();
    service.loadRole().subscribe({ error });
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Administrateur });
    http
      .expectOne('/api/auth/refresh')
      .flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    expect(error).toHaveBeenCalledOnce();
    expect(service.role()).toBeNull();
    expect(service.roleLoadError()).toBe(true);
  });

  it('reads accented roles in a token as UTF-8', () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ role: 'Adhérent' }));
    const payload = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    localStorage.setItem('rekor-access-token', `header.${payload}.signature`);
    const service = TestBed.inject(AuthService);
    service.loadRole().subscribe();
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Adhrent });
    http.expectNone('/api/auth/refresh');
    expect(service.role()).toBe(UserDetails.RoleEnum.Adhrent);
  });

  it('keeps login successful when loading the profile role fails', () => {
    const service = TestBed.inject(AuthService);
    const complete = vi.fn();
    service
      .login({
        email: 'joueur@example.com',
        password: 'motdepasse',
        associationName: 'Gières Volley-Ball',
      })
      .subscribe({ complete });

    http.expectOne('/api/auth/login').flush({
      access_token: 'token-123',
      refresh_token: 'refresh-123',
    });
    http
      .expectOne('/api/users/me')
      .flush('Profil indisponible', { status: 500, statusText: 'Server Error' });

    expect(complete).toHaveBeenCalledOnce();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.roleLoadError()).toBe(true);
  });

  it('restores and clears a stored session', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    localStorage.setItem('rekor-refresh-token', 'existing-refresh');
    const service = TestBed.inject(AuthService);

    expect(service.isAuthenticated()).toBe(true);
    service.logout();

    expect(localStorage.getItem('rekor-access-token')).toBeNull();
    expect(localStorage.getItem('rekor-refresh-token')).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('revokes the server session before clearing the local tokens', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    localStorage.setItem('rekor-refresh-token', 'existing-refresh');
    const service = TestBed.inject(AuthService);
    service.logoutFromServer().subscribe();
    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ refresh_token: 'existing-refresh' });
    expect(service.isAuthenticated()).toBe(true);
    expect(service.logoutInProgress()).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(service.isAuthenticated()).toBe(false);
    expect(service.logoutInProgress()).toBe(false);
    expect(localStorage.getItem('rekor-access-token')).toBeNull();
    expect(localStorage.getItem('rekor-refresh-token')).toBeNull();
  });

  it('retains the session and reports logout failures for retry', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    localStorage.setItem('rekor-refresh-token', 'existing-refresh');
    const service = TestBed.inject(AuthService);
    const error = vi.fn();
    service.logoutFromServer().subscribe({ error });
    http
      .expectOne('/api/auth/logout')
      .flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    expect(error).toHaveBeenCalledOnce();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.logoutInProgress()).toBe(false);
    expect(localStorage.getItem('rekor-refresh-token')).toBe('existing-refresh');
  });

  it('waits for token rotation and revokes the newest refresh token', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    localStorage.setItem('rekor-refresh-token', 'existing-refresh');
    const service = TestBed.inject(AuthService);
    service.refresh().subscribe();
    const refresh = http.expectOne('/api/auth/refresh');
    service.logoutFromServer().subscribe();
    service.logoutFromServer().subscribe();
    http.expectNone('/api/auth/logout');
    refresh.flush({ access_token: 'new-access', refresh_token: 'new-refresh' });
    const logout = http.expectOne('/api/auth/logout');
    expect(logout.request.body).toEqual({ refresh_token: 'new-refresh' });
    logout.flush(null, { status: 204, statusText: 'No Content' });
    expect(service.isAuthenticated()).toBe(false);
  });

  it('does not clear a new session when an old logout finishes', () => {
    localStorage.setItem('rekor-access-token', 'existing-token');
    localStorage.setItem('rekor-refresh-token', 'existing-refresh');
    const service = TestBed.inject(AuthService);
    const error = vi.fn();
    service.logoutFromServer().subscribe({ error });
    const logout = http.expectOne('/api/auth/logout');
    service
      .login({ email: 'new@example.com', password: 'password', associationName: 'Club' })
      .subscribe();
    http
      .expectOne('/api/auth/login')
      .flush({ access_token: 'new-access', refresh_token: 'new-refresh' });
    http.expectOne('/api/users/me').flush({ role: UserDetails.RoleEnum.Visiteur });
    logout.flush(null, { status: 204, statusText: 'No Content' });
    expect(error).toHaveBeenCalledOnce();
    expect(localStorage.getItem('rekor-refresh-token')).toBe('new-refresh');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('skips localStorage calls when unavailable (SSR)', () => {
    vi.stubGlobal('localStorage', undefined);

    const service = TestBed.inject(AuthService);
    service
      .login({
        associationName: 'Gières Volley-Ball',
        email: 'joueur@example.com',
        password: 'motdepasse',
      })
      .subscribe();
    expect(service.isAuthenticated()).toBe(false);
    http.expectOne('/api/auth/login').flush({
      access_token: 'token-123',
      refresh_token: 'refresh-123',
    });
    http.expectOne('/api/users/me').flush({
      id: '1',
      name: 'Martin',
      email: 'joueur@example.com',
      pronoun: UserDetails.PronounEnum.Il,
      role: UserDetails.RoleEnum.Visiteur,
    });
    expect(service.isAuthenticated()).toBe(true);

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
  });
});
