import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, catchError, finalize, forkJoin, from, mergeMap, of } from 'rxjs';
import { UsersService } from '../../api/api/users.service';
import { AdminUpdateProfileInput } from '../../api/model/adminUpdateProfileInput';
import { UserDetails } from '../../api/model/userDetails';
import { UserListItem } from '../../api/model/userListItem';
import { AuthService } from '../../services/auth.service';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';

interface MemberEntry {
  summary: UserListItem;
  details: UserDetails | null;
  error: boolean;
}

@Component({
  imports: [Banner, Button, DatePipe, ReactiveFormsModule],
  selector: 'app-component-adherents-admin',
  templateUrl: './component-adherents-admin.html',
  styleUrl: './component-adherents-admin.css',
})
export class ComponentAdherentsAdmin {
  private readonly usersService = inject(UsersService);
  protected readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private generation = 0;
  private sessionId = this.auth.sessionId;

  protected readonly members = signal<MemberEntry[]>([]);
  protected readonly roles = signal<AdminUpdateProfileInput.RoleEnum[]>([]);
  protected readonly currentUserId = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadingDetails = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionSuccess = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly validatingId = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly pronouns = Object.values(UserDetails.PronounEnum);
  protected readonly visitorRole = UserDetails.RoleEnum.Visiteur;

  protected readonly memberForm = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required]],
    firstName: [''],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    birthday: [''],
    pronoun: new FormControl<UserDetails.PronounEnum>(UserDetails.PronounEnum.Iel, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    role: new FormControl<AdminUpdateProfileInput.RoleEnum | null>(null, [Validators.required]),
  });

  constructor() {
    this.loadMembers();
  }

  protected loadMembers(): void {
    if (this.loading() || this.loadingDetails() || this.saving() || this.validatingId()) return;
    if (!this.auth.isAuthenticated()) {
      this.loadError.set('Connectez-vous pour consulter les adhérents.');
      return;
    }

    this.sessionId = this.auth.sessionId;
    const generation = ++this.generation;
    this.members.set([]);
    this.roles.set([]);
    this.currentUserId.set(null);
    this.closeForm();
    this.loadError.set(null);
    this.actionError.set(null);
    this.actionSuccess.set(null);
    this.loading.set(true);

    forkJoin({
      members: this.usersService.listUsers(),
      roles: this.usersService.listUserRoles(),
      me: this.usersService.getMyProfile(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ members, roles, me }) => {
          if (!this.isCurrentSession(generation)) return;
          const knownRoles = Object.values(AdminUpdateProfileInput.RoleEnum);
          if (!roles.length || roles.some((role) => !knownRoles.some((known) => known === role))) {
            this.loadError.set('La liste des rôles reçue du serveur est incompatible.');
            return;
          }
          this.roles.set(knownRoles.filter((role) => roles.includes(role)));
          this.currentUserId.set(me.id);
          this.members.set(
            members.map((summary) => ({
              summary,
              details: summary.id === me.id ? me : null,
              error: false,
            })),
          );
          this.loadDetails(
            members.filter((member) => member.id !== me.id),
            generation,
          );
        },
        error: () => {
          if (this.isCurrentSession(generation)) {
            this.loadError.set(
              'Impossible de charger les adhérents et les rôles. Veuillez réessayer.',
            );
          } else if (!this.auth.isAuthenticated()) {
            this.loadError.set('Votre session a expiré. Veuillez vous reconnecter.');
          }
        },
      });
  }

  private loadDetails(members: UserListItem[], generation: number): void {
    if (!members.length) return;
    this.loadingDetails.set(true);
    from(members)
      .pipe(
        mergeMap(
          (member) =>
            this.usersService.getUser(member.id).pipe(
              catchError(() => of(null)),
              mergeMap((details) => {
                if (this.isCurrentSession(generation)) {
                  this.members.update((entries) =>
                    entries.map((entry) =>
                      entry.summary.id === member.id
                        ? { ...entry, details, error: details === null }
                        : entry,
                    ),
                  );
                } else if (!this.auth.isAuthenticated()) {
                  this.loadError.set('Votre session a expiré. Veuillez vous reconnecter.');
                }
                return EMPTY;
              }),
            ),
          4,
        ),
        finalize(() => this.loadingDetails.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected startEdit(member: UserDetails): void {
    if (
      !this.isCurrentSession(this.generation) ||
      this.saving() ||
      this.validatingId() ||
      member.id === this.currentUserId()
    )
      return;
    this.actionError.set(null);
    this.actionSuccess.set(null);
    this.submitted.set(false);
    this.editingId.set(member.id);
    this.memberForm.reset({
      name: member.name,
      firstName: member.firstName ?? '',
      email: member.email,
      phoneNumber: member.phoneNumber ?? '',
      birthday: member.birthday?.slice(0, 10) ?? '',
      pronoun: member.pronoun,
      role: member.role,
    });
  }

  protected closeForm(): void {
    if (this.saving()) return;
    this.editingId.set(null);
    this.submitted.set(false);
  }

  protected save(): void {
    const id = this.editingId();
    if (!id || !this.isCurrentSession(this.generation) || this.saving() || this.validatingId())
      return;
    this.submitted.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);
    const values = this.memberForm.getRawValue();
    if (this.memberForm.invalid || !values.role || !this.roles().includes(values.role)) {
      this.memberForm.markAllAsTouched();
      return;
    }
    const member = this.members().find((entry) => entry.summary.id === id)?.details;
    if (!member) {
      this.actionError.set('Le profil de cet adhérent est indisponible.');
      return;
    }
    if (member.birthday && !values.birthday) {
      this.actionError.set('La suppression de la date de naissance n’est pas prise en charge.');
      return;
    }
    if (member.firstName && !values.firstName) {
      this.actionError.set('La suppression du prénom n’est pas prise en charge.');
      return;
    }
    const role = values.role;
    const generation = this.generation;
    this.saving.set(true);
    this.usersService
      .updateUser(id, {
        name: values.name,
        ...(values.firstName ? { firstName: values.firstName } : {}),
        email: values.email,
        phoneNumber: values.phoneNumber,
        ...(values.birthday ? { birthday: values.birthday } : {}),
        pronoun: values.pronoun,
        role,
      })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (!this.isCurrentSession(generation)) return;
          this.members.update((entries) =>
            entries.map((entry) =>
              entry.summary.id === id
                ? {
                    ...entry,
                    summary: {
                      ...entry.summary,
                      name: values.name,
                      firstName: values.firstName,
                      email: values.email,
                    },
                    details: { ...member, ...values, role, birthday: values.birthday || undefined },
                  }
                : entry,
            ),
          );
          this.editingId.set(null);
          this.actionSuccess.set('Le profil et le rôle ont été enregistrés.');
        },
        error: (error: unknown) => this.reportActionError(error, generation),
      });
  }

  protected validate(member: UserDetails): void {
    if (
      !this.isCurrentSession(this.generation) ||
      this.saving() ||
      this.validatingId() ||
      member.role !== this.visitorRole
    )
      return;
    this.actionError.set(null);
    this.actionSuccess.set(null);
    const generation = this.generation;
    this.validatingId.set(member.id);
    this.usersService
      .validateUser(member.id)
      .pipe(
        finalize(() => this.validatingId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (!this.isCurrentSession(generation)) return;
          this.members.update((entries) =>
            entries.map((entry) =>
              entry.summary.id === member.id && entry.details
                ? { ...entry, details: { ...entry.details, role: UserDetails.RoleEnum.Adhrent } }
                : entry,
            ),
          );
          if (this.editingId() === member.id) this.closeForm();
          this.actionSuccess.set('L’utilisateur a été validé comme adhérent.');
        },
        error: (error: unknown) => this.reportActionError(error, generation),
      });
  }

  protected removeMemberFromList(member: UserDetails): void {
    if (
      !this.isCurrentSession(this.generation) ||
      member.id === this.currentUserId() ||
      this.saving() ||
      this.validatingId() ||
      this.editingId()
    )
      return;

    const name = [member.firstName, member.name].filter(Boolean).join(' ');
    if (
      !globalThis.confirm(
        `Retirer ${name} de cette liste ? Le compte ne sera pas supprimé et réapparaîtra à l’actualisation.`,
      )
    )
      return;

    this.members.update((entries) => entries.filter((entry) => entry.summary.id !== member.id));
    this.actionError.set(null);
    this.actionSuccess.set(`${name} a été retiré de la liste. Le compte est toujours actif.`);
  }

  private isCurrentSession(generation: number): boolean {
    return (
      this.generation === generation &&
      this.sessionId === this.auth.sessionId &&
      this.auth.isAuthenticated()
    );
  }

  private reportActionError(error: unknown, generation: number): void {
    if (!this.isCurrentSession(generation)) {
      if (!this.auth.isAuthenticated())
        this.actionError.set('Votre session a expiré. Veuillez vous reconnecter.');
      return;
    }
    this.actionError.set(
      error instanceof HttpErrorResponse && error.status === 403
        ? 'Cette opération n’est pas autorisée.'
        : 'Impossible d’enregistrer cette modification. Veuillez réessayer.',
    );
  }
}
