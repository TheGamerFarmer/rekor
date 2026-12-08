import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

import { Button } from './components/component-button/button';
import { AuthService } from './services/auth.service';
import { UserDetails } from './api/model/userDetails';

@Component({
  imports: [Button, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly authService = inject(AuthService);
  protected readonly roles = UserDetails.RoleEnum;
  protected readonly logoutError = signal<string | null>(null);
  private readonly router = inject(Router);

  /** Loads the user's role when restoring an existing session. */
  constructor() {
    if (this.authService.isAuthenticated()) {
      this.authService.loadRole().subscribe({ error: () => undefined });
    }
  }

  /** Ends the current session. */
  protected logout(): void {
    this.logoutError.set(null);
    this.authService.logoutFromServer().subscribe({
      next: () => void this.router.navigate(['/accueil']),
      error: () =>
        this.logoutError.set('Impossible de révoquer votre session. Veuillez réessayer.'),
    });
  }
}
