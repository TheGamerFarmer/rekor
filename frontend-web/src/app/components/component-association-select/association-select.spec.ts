import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { provideApi } from '../../api';
import { AssociationOptionsService } from '../../services/association-options.service';
import { AssociationSelect } from './association-select';

describe('AssociationSelect', () => {
  it('displays loading, error and validation states and retries using the supplied control', () => {
    TestBed.configureTestingModule({
      imports: [AssociationSelect],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApi({ basePath: '/api' }),
        AssociationOptionsService,
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const options = TestBed.inject(AssociationOptionsService);
    const control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
    const fixture = TestBed.createComponent(AssociationSelect);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('submitted', true);
    options.load(control);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chargement des associations');
    http
      .expectOne('/api/association')
      .flush('Unavailable', { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('select').getAttribute('aria-describedby')).toBe(
      'association-error',
    );
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les associations');
    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    http.expectOne('/api/association').flush([{ _id: '1', name: 'Club', address: 'Rue du sport' }]);
    fixture.detectChanges();
    expect(control.value).toBe('Club');
    expect(
      fixture.nativeElement.querySelector('select').getAttribute('aria-describedby'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('select').textContent).toContain('Club');
    control.setValue('');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sélectionnez une association.');
    expect(fixture.nativeElement.querySelector('select').getAttribute('aria-invalid')).toBe('true');
    http.verify();
  });
});
