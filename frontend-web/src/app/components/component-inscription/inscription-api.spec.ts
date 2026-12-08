import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideApi } from '../../api';
import { ComponentInscription } from './component-inscription';

describe('Registration API integration', () => {
  it('loads associations and omits the optional birthday from registration', () => {
    TestBed.configureTestingModule({
      imports: [ComponentInscription],
      providers: [
        provideRouter([{ path: 'connexion', redirectTo: '' }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApi('/api'),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ComponentInscription);
    const associations = http.expectOne('/api/association');
    expect(associations.request.method).toBe('GET');
    associations.flush([
      { _id: '1', name: 'Club A', address: 'A' },
      { _id: '2', name: 'Club B', address: 'B' },
    ]);
    fixture.componentInstance['registrationForm'].patchValue({
      associationName: 'Club B',
      firstName: 'Ada',
      lastName: 'Lovelace',
      pronoun: 'Elle',
      email: 'ada@example.com',
      phone: '0600000000',
      password: 'Motdepasse1!',
      confirmPassword: 'Motdepasse1!',
      internalRules: true,
      privacyPolicy: true,
    });
    fixture.componentInstance['submit']();
    const request = http.expectOne('/api/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.associationName).toBe('Club B');
    expect(request.request.body).not.toHaveProperty('birthday');
    request.flush(null, { status: 201, statusText: 'Created' });
    fixture.destroy();
    http.verify();
  });
});
