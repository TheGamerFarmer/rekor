import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { AuthService } from '../../services/auth.service';
import { AssociationOptionsService } from '../../services/association-options.service';
import { AssociationSelect } from '../component-association-select/association-select';

@Component({
  imports: [Banner, Button, ReactiveFormsModule, RouterLink, AssociationSelect],
  providers: [AssociationOptionsService],
  selector: 'app-component-connexion',
  styleUrl: './component-connexion.css',
  templateUrl: './component-connexion.html',
})
export class ComponentConnexion {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly associationOptions = inject(AssociationOptionsService);
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly loginError = signal<string | null>(null);
  protected readonly registrationSuccess = signal(
    this.router.getCurrentNavigation()?.extras.state?.['registrationSuccess'] === true,
  );
  protected readonly passwordChanged = signal(
    this.router.getCurrentNavigation()?.extras.state?.['passwordChanged'] === true,
  );
  protected readonly accountDeleted = signal(
    this.router.getCurrentNavigation()?.extras.state?.['accountDeleted'] === true,
  );

  protected readonly loginForm = new FormBuilder().nonNullable.group({
    associationName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  constructor() {
    this.associationOptions.load(this.loginForm.controls.associationName);
  }

  /** Marks the login attempt and exposes validation errors when needed. */
  protected submit(): void {
    this.submitted.set(true);
    this.loginError.set(null);

    if (
      this.loginForm.invalid ||
      !this.associationOptions.contains(this.loginForm.controls.associationName.value)
    ) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { associationName, email, password } = this.loginForm.getRawValue();
    this.authService.login({ associationName, email, password }).subscribe({
      next: () => void this.router.navigate(['/compte']),
      error: () => this.loginError.set('E-mail ou mot de passe incorrect.'),
    });
  }
}
