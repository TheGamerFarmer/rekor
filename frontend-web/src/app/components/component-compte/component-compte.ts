import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RegisterInput } from '../../api/model/registerInput';
import { UserDetails } from '../../api/model/userDetails';
import { UsersService } from '../../api/api/users.service';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { AuthService } from '../../services/auth.service';
import { finalize } from 'rxjs';

/** Ensures that the new password confirmation matches the new password. */
function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmation = control.get('confirmPassword')?.value;

  return password === confirmation ? null : { passwordsMismatch: true };
}

@Component({
  imports: [Banner, Button, ReactiveFormsModule],
  selector: 'app-component-compte',
  styleUrl: './component-compte.css',
  templateUrl: './component-compte.html',
})
export class ComponentCompte {
  protected readonly profileSaved = signal(false);
  protected readonly profileSaveError = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly deleteError = signal<string | null>(null);
  protected readonly logoutError = signal<string | null>(null);
  protected readonly deleteConfirmed = signal(false);
  protected readonly profileLoaded = signal(false);
  protected readonly saving = signal(false);
  protected readonly changingPassword = signal(false);
  protected readonly deleting = signal(false);
  protected readonly busy = computed(
    () => this.saving() || this.changingPassword() || this.deleting(),
  );
  protected readonly profileError = signal<string | null>(null);
  protected readonly profileRole = signal<UserDetails.RoleEnum | null>(null);
  protected readonly certificateConsentError = signal(false);
  protected readonly certificateUnavailable = signal(false);
  protected readonly certificateDateError = signal(false);

  private readonly router = inject(Router);
  protected readonly authService = inject(AuthService);
  private readonly usersService = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  private savedBirthday = '';
  protected readonly pronouns = Object.values(RegisterInput.PronounEnum);

  /** Loads the signed-in user's profile and account-specific controls. */
  constructor() {
    this.accountForm.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.profileSaved.set(false));

    if (this.authService.isAuthenticated()) {
      const sessionId = this.authService.sessionId;
      this.usersService
        .getMyProfile()
        .pipe(takeUntilDestroyed())
        .subscribe({
          next: (profile) => {
            if (sessionId !== this.authService.sessionId || !this.authService.isAuthenticated()) {
              return;
            }

            this.profileRole.set(profile.role);
            const values = {
              firstName: profile.firstName ?? '',
              lastName: profile.name,
              pronoun: profile.pronoun,
              email: profile.email,
              phone: profile.phoneNumber ?? '',
              birthday: profile.birthday?.slice(0, 10) ?? '',
              healthData: profile.medicalCertificate,
              imageRights: profile.rightOfPublicity,
            };
            const controls = this.accountForm.controls;
            if (controls.firstName.pristine) controls.firstName.setValue(values.firstName);
            if (controls.lastName.pristine) controls.lastName.setValue(values.lastName);
            if (controls.pronoun.pristine) controls.pronoun.setValue(values.pronoun);
            if (controls.email.pristine) controls.email.setValue(values.email);
            if (controls.phone.pristine) controls.phone.setValue(values.phone);
            if (controls.birthday.pristine) controls.birthday.setValue(values.birthday);
            if (controls.healthData.pristine) controls.healthData.setValue(values.healthData);
            if (controls.imageRights.pristine) controls.imageRights.setValue(values.imageRights);
            this.savedBirthday = values.birthday;
            this.profileLoaded.set(true);
          },
          error: () => {
            if (sessionId === this.authService.sessionId) {
              this.profileError.set('Impossible de charger votre profil. Veuillez réessayer.');
            } else if (!this.authService.isAuthenticated()) {
              this.profileError.set('Votre session a expiré. Veuillez vous reconnecter.');
            }
          },
        });
    } else {
      this.profileError.set('Connectez-vous pour consulter votre profil.');
    }
  }

  protected readonly accountForm = new FormBuilder().nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    pronoun: new FormControl<RegisterInput.PronounEnum | null>(null, [Validators.required]),
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    birthday: [''],
    healthData: [false],
    imageRights: [false],
  });

  protected readonly passwordForm = new FormBuilder().nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  /** Saves the authenticated user's profile. */
  protected save(): void {
    if (this.busy() || !this.profileLoaded() || !this.authService.isAuthenticated()) return;
    this.profileSaved.set(false);
    this.profileSaveError.set(null);
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }

    const values = this.accountForm.getRawValue();
    if (!values.birthday && this.savedBirthday) {
      this.profileSaveError.set(
        'La suppression de la date de naissance n’est pas encore prise en charge.',
      );
      return;
    }

    const sessionId = this.authService.sessionId;
    this.saving.set(true);
    this.usersService
      .updateMyProfile({
        firstName: values.firstName,
        name: values.lastName,
        email: values.email,
        pronoun: values.pronoun ?? undefined,
        phoneNumber: values.phone,
        ...(values.birthday ? { birthday: values.birthday } : {}),
        medicalCertificate: values.healthData,
        rightOfPublicity: values.imageRights,
      })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (sessionId !== this.authService.sessionId || !this.authService.isAuthenticated())
            return;
          this.savedBirthday = values.birthday;
          this.profileSaved.set(true);
        },
        error: () => {
          if (sessionId === this.authService.sessionId) {
            this.profileSaveError.set(
              'Impossible d’enregistrer vos informations. Veuillez réessayer.',
            );
          } else if (!this.authService.isAuthenticated()) {
            this.profileSaveError.set('Votre session a expiré. Veuillez vous reconnecter.');
          }
        },
      });
  }

  /** Changes the password and asks the user to sign in again. */
  protected changePassword(): void {
    if (this.busy() || !this.profileLoaded() || !this.authService.isAuthenticated()) return;
    this.passwordError.set(null);
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    const sessionId = this.authService.sessionId;
    this.changingPassword.set(true);
    this.usersService
      .changeMyPassword({ old_password: currentPassword, new_password: newPassword })
      .pipe(
        finalize(() => this.changingPassword.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (sessionId !== this.authService.sessionId || !this.authService.isAuthenticated())
            return;
          this.passwordForm.reset();
          this.authService.logout();
          void this.router.navigate(['/connexion'], { state: { passwordChanged: true } });
        },
        error: (error: unknown) => {
          if (sessionId !== this.authService.sessionId) {
            if (!this.authService.isAuthenticated()) {
              this.passwordError.set('Votre session a expiré. Veuillez vous reconnecter.');
            }
            return;
          }
          this.passwordError.set(
            error instanceof HttpErrorResponse && error.status === 401
              ? 'Mot de passe actuel incorrect ou session expirée.'
              : 'Impossible de modifier votre mot de passe. Veuillez réessayer.',
          );
        },
      });
  }

  protected get certificateMinimumDate(): string {
    const today = new Date();
    const year = today.getFullYear() - 3;
    const month = today.getMonth();
    const day = Math.min(today.getDate(), new Date(year, month + 1, 0).getDate());
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  protected get certificateMaximumDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  protected validateCertificateDate(input: HTMLInputElement): boolean {
    const invalid =
      input.validity.badInput ||
      (!!input.value &&
        (input.value < this.certificateMinimumDate || input.value > this.certificateMaximumDate));
    this.certificateDateError.set(invalid);
    return !invalid;
  }

  protected transmitCertificate(dateInput: HTMLInputElement): void {
    const hasConsent = this.accountForm.controls.healthData.value;
    this.certificateConsentError.set(!hasConsent);
    const validDate = this.validateCertificateDate(dateInput);
    this.certificateUnavailable.set(hasConsent && validDate);
  }

  /** Deletes the authenticated account only after confirmation. */
  protected deleteAccount(): void {
    if (
      !this.deleteConfirmed() ||
      this.busy() ||
      !this.profileLoaded() ||
      !this.authService.isAuthenticated()
    )
      return;
    this.deleteError.set(null);
    const sessionId = this.authService.sessionId;
    this.deleting.set(true);
    this.usersService
      .deleteMyProfile()
      .pipe(
        finalize(() => this.deleting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (sessionId !== this.authService.sessionId || !this.authService.isAuthenticated())
            return;
          this.authService.logout();
          void this.router.navigate(['/connexion'], { state: { accountDeleted: true } });
        },
        error: (error: unknown) => {
          if (sessionId !== this.authService.sessionId) {
            if (!this.authService.isAuthenticated()) {
              this.deleteError.set('Votre session a expiré. Veuillez vous reconnecter.');
            }
            return;
          }
          this.deleteError.set(
            error instanceof HttpErrorResponse && error.status === 403
              ? 'Le dernier administrateur ne peut pas supprimer son compte.'
              : 'Impossible de supprimer votre compte. Veuillez réessayer.',
          );
        },
      });
  }

  /** Returns the user to the home page. */
  protected logout(): void {
    this.logoutError.set(null);
    this.authService.logoutFromServer().subscribe({
      next: () => void this.router.navigate(['/accueil']),
      error: () =>
        this.logoutError.set('Impossible de révoquer votre session. Veuillez réessayer.'),
    });
  }
}
