import { Service } from '@angular/core';
import { DocumentInterface } from '../interfaces/document-interface';
import { Observable, of } from 'rxjs';

@Service()
export class MockDocumentService {
  private documents: DocumentInterface[] = [
    {
      id: 8,
      titre: 'Ouverture des inscriptions – Saison 2026-2027',
      type: 'Annonce',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 20),
      nom_fichier: 'ouverture_inscriptions_2026_2027.pdf',
    },
    {
      id: 7,
      titre: 'Tournoi amical du club',
      type: 'Événement',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 11, 17),
      nom_fichier: 'tournoi_amical_decembre.pdf',
    },
    {
      id: 6,
      titre: "L'équipe féminine décroche une belle victoire",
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
      id: 3,
      titre: "Une victoire importante à l'extérieur !",
      type: 'Résultat',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 10, 29),
      nom_fichier: 'resultat_victoire_exterieur.pdf',
    },
    {
      id: 2,
      titre: "Réunion du bureau de l'association",
      type: 'Réunion',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 10, 25),
      nom_fichier: 'convocation_reunion_bureau.pdf',
    },
    {
      id: 1,
      titre: 'Assemblée générale annuelle du club',
      type: 'Réunion',
      association_name: 'Club de Volley',
      upload_date: new Date(2026, 10, 20),
      nom_fichier: 'convocation_assemblee_generale.pdf',
    },
  ];

  getDocuments(): Observable<DocumentInterface[]> {
    return of(this.documents);
  }
}
