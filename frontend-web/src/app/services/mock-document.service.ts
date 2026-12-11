import { Service } from '@angular/core';
import { DocumentInterface } from '../interfaces/document-interface';
import { Observable, of } from 'rxjs';

@Service()
export class MockDocumentService {
  private documents: DocumentInterface[] = [
    {
      id: 7,
      titre: 'Affiche du tournoi amical du club',
      type: 'Événement',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 17),
      nom_fichier: 'tournoi_amical_decembre.pdf',
    },
    {
      id: 6,
      titre: 'Tableau récapitulatif des résultats de la saison 2026-2027',
      type: 'Résultat',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 12),
      nom_fichier: 'resultat_equipe_feminine.pdf',
    },
    {
      id: 5,
      titre: 'Stage de perfectionnement pendant les vacances',
      type: 'Annonce',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 8),
      nom_fichier: 'stage_perfectionnement_vacances.pdf',
    },
    {
      id: 4,
      titre: 'Le club accueille de nouveaux bénévoles',
      type: 'Vie du club',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 3),
      nom_fichier: 'bienvenue_nouveaux_benevoles.pdf',
    },
    {
      id: 2,
      titre: "Compte rendu de la réunion du bureau de l'association",
      type: 'Réunion',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 10, 25),
      nom_fichier: 'compte_rendu_reunion_bureau.pdf',
    },
    {
      id: 1,
      titre: "Compte rendu de l'Assemblée générale annuelle du club",
      type: 'Réunion',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 10, 20),
      nom_fichier: 'compte_rendu_assemblee_generale.pdf',
    },
  ];

  getDocuments(): Observable<DocumentInterface[]> {
    return of(this.documents);
  }
}
