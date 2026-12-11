import { Routes } from '@angular/router';

import { ComponentAccueil } from './components/component-accueil/component-accueil';
import { ComponentCompte } from './components/component-compte/component-compte';
import { ComponentConnexion } from './components/component-connexion/component-connexion';
import { ComponentActualite } from './components/component-actualite/component-actualite';
import { ComponentActualiteDetail } from './components/component-actualite-detail/component-actualite-detail';
import { ComponentActualiteAdmin } from './components/component-actualite-admin/component-actualite-admin';
import { ComponentActualitesAdmin } from './components/component-actualites-admin/component-actualites-admin';
import { ComponentInscription } from './components/component-inscription/component-inscription';
import { ComponentClub } from './components/component-club/component-club';
import { ComponentEvenement } from './components/component-evenement/component-evenement';
import { ComponentEvenementDetails } from './components/component-evenement-details/component-evenement-details';
import { ComponentEvenementAdmin } from './components/component-evenement-admin/component-evenement-admin';
import { ComponentEvenementsAdmin } from './components/component-evenements-admin/component-evenements-admin';
import { ComponentRegles } from './components/component-regles/component-regles';
import { ComponentAdherentsAdmin } from './components/component-adherents-admin/component-adherents-admin';
import { ComponentPolitique } from './components/component-inscription/politique';
import { ComponentReglement } from './components/component-inscription/reglement';
import { ComponentCredits } from './components/component-credits/component-credits';
import { ComponentTresorerie } from './components/component-tresorerie/component-tresorerie';
import {
  administratorGuard,
  eventManagementGuard,
  publicationManagementGuard,
  adherentAndUpGuard,
} from './services/role.guard';
import { ComponentFaq } from './components/component-faq/component-faq';
import { ComponentArchiveDocuments } from './components/component-archive-documents/component-archive-documents';

export const routes: Routes = [
  { path: '', component: ComponentAccueil },
  { path: 'compte', component: ComponentCompte },
  { path: 'connexion', component: ComponentConnexion },
  { path: 'actualites', component: ComponentActualite },
  { path: 'actualites/:id', component: ComponentActualiteDetail },
  {
    path: 'admin/actualites',
    component: ComponentActualitesAdmin,
    canActivate: [publicationManagementGuard],
  },
  {
    path: 'admin/actualites/nouveau',
    component: ComponentActualiteAdmin,
    canActivate: [publicationManagementGuard],
  },
  {
    path: 'admin/actualites/:id/modifier',
    component: ComponentActualiteAdmin,
    canActivate: [publicationManagementGuard],
  },
  { path: 'inscription', component: ComponentInscription },
  { path: 'politique-confidentialite', component: ComponentPolitique },
  { path: 'reglement-interieur', component: ComponentReglement },
  { path: 'credits', component: ComponentCredits },
  { path: 'presentation-club', component: ComponentClub },
  { path: 'regles', component: ComponentRegles },
  { path: 'evenements', component: ComponentEvenement },
  { path: 'evenements/:id', component: ComponentEvenementDetails },
  {
    path: 'archive-documents',
    component: ComponentArchiveDocuments,
    canActivate: [adherentAndUpGuard],
  },
  {
    path: 'admin/evenements',
    component: ComponentEvenementsAdmin,
    canActivate: [eventManagementGuard],
  },
  {
    path: 'admin/evenements/nouveau',
    component: ComponentEvenementAdmin,
    canActivate: [eventManagementGuard],
  },
  {
    path: 'admin/evenements/:id/modifier',
    component: ComponentEvenementAdmin,
    canActivate: [eventManagementGuard],
  },
  {
    path: 'admin/evenements/:slug/modifier',
    component: ComponentEvenementAdmin,
    canActivate: [eventManagementGuard],
  },
  {
    path: 'admin/adherents',
    component: ComponentAdherentsAdmin,
    canActivate: [administratorGuard],
  },
  {
    path: 'admin/tresorerie',
    component: ComponentTresorerie,
    canActivate: [administratorGuard],
  },
  { path: 'faq', component: ComponentFaq },
  { path: '**', redirectTo: '' },
];
