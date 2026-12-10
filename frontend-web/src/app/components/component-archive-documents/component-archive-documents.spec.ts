import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { of } from 'rxjs';

import { ComponentArchiveDocuments } from './component-archive-documents';
import { MockDocumentService } from '../../services/mock-document.service';
import { DateService } from '../../services/date.service';
import { DocumentInterface } from '../../interfaces/document-interface';

describe('ComponentArchiveDocuments', () => {
  let component: ComponentArchiveDocuments;
  let fixture: ComponentFixture<ComponentArchiveDocuments>;

  let mockDocumentService: {
    getDocuments: ReturnType<typeof vi.fn>;
  };

  let dateService: DateService;

  const documents: DocumentInterface[] = [
    {
      id: 1,
      titre: 'Résultat du tournoi régional',
      type: 'Résultat',
      association_name: 'Club de volley',
      upload_date: new Date(2026, 0, 15),
      nom_fichier: 'resultat.pdf',
    },
    {
      id: 2,
      titre: 'Compte rendu assemblée générale',
      type: 'Réunion',
      association_name: 'Club de volley',
      upload_date: new Date(2026, 1, 20),
      nom_fichier: 'reunion.pdf',
    },
    {
      id: 3,
      titre: 'Règlement intérieur',
      type: 'Divers',
      association_name: 'Club de volley',
      upload_date: new Date(2026, 2, 10),
      nom_fichier: 'reglement.pdf',
    },
    {
      id: 4,
      titre: 'Résultat du championnat',
      type: 'Résultat',
      association_name: 'Club de volley',
      upload_date: new Date(2026, 3, 5),
      nom_fichier: 'championnat.pdf',
    },
  ];

  beforeEach(async () => {
    mockDocumentService = {
      getDocuments: vi.fn().mockReturnValue(of(documents)),
    };

    await TestBed.configureTestingModule({
      imports: [ComponentArchiveDocuments],
      providers: [
        {
          provide: MockDocumentService,
          useValue: mockDocumentService,
        },
        DateService,
      ],
    }).compileComponents();

    dateService = TestBed.inject(DateService);
    fixture = TestBed.createComponent(ComponentArchiveDocuments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // -----------------------------------------
  // Création du composant
  // -----------------------------------------

  it('devrait créer le composant', () => {
    expect(component).toBeTruthy();
  });

  // -----------------------------------------
  // Récupération des documents
  // -----------------------------------------

  it('devrait récupérer les documents depuis le service', () => {
    expect(mockDocumentService.getDocuments).toHaveBeenCalledOnce();
  });

  it('devrait enregistrer les documents récupérés', () => {
    expect(component.documentsModel()).toEqual(documents);
  });

  // -----------------------------------------
  // Classement des documents
  // -----------------------------------------

  it('devrait classer les documents de type Résultat', () => {
    expect(component.docsResultatModel()).toEqual([documents[0], documents[3]]);
  });

  it('devrait classer les documents de type Réunion', () => {
    expect(component.docsReunionModel()).toEqual([documents[1]]);
  });

  it('devrait classer les autres documents dans Divers', () => {
    expect(component.docsDiversModel()).toEqual([documents[2]]);
  });

  it('devrait répartir tous les documents dans les bonnes catégories', () => {
    const totalDocuments =
      component.docsResultatModel().length +
      component.docsReunionModel().length +
      component.docsDiversModel().length;

    expect(totalDocuments).toBe(documents.length);
  });

  // -----------------------------------------
  // Conversion des dates
  // -----------------------------------------

  it('devrait convertir correctement les mois', () => {
    expect(dateService.monthToShortStr(1)).toBe('Jan');
    expect(dateService.monthToShortStr(2)).toBe('Fev');
    expect(dateService.monthToShortStr(3)).toBe('Mar');
    expect(dateService.monthToShortStr(4)).toBe('Avr');
    expect(dateService.monthToShortStr(12)).toBe('Dec');
  });

  it('devrait enregistrer les mois associés aux identifiants des documents', () => {
    expect(component.monthPerDocumentsModel()).toEqual({
      1: 'Jan',
      2: 'Fev',
      3: 'Mar',
      4: 'Avr',
    });
  });

  // -----------------------------------------
  // Affichage HTML
  // -----------------------------------------

  it('devrait afficher les trois sections de documents', () => {
    const sections = fixture.nativeElement.querySelectorAll('main section');

    expect(sections.length).toBe(3);
  });

  it('devrait afficher les documents dans la section Résultats', () => {
    const resultat = fixture.nativeElement.querySelectorAll('.resultats-container article');

    expect(resultat.length).toBe(2);
  });

  it('devrait afficher les documents dans la section Réunions', () => {
    const reunions = fixture.nativeElement.querySelectorAll('.reunions-container article');

    expect(reunions.length).toBe(1);
  });

  it('devrait afficher les documents dans la section Autres', () => {
    const divers = fixture.nativeElement.querySelectorAll('.autres-container article');

    expect(divers.length).toBe(1);
  });

  it('devrait afficher les titres des documents', () => {
    const titres = fixture.nativeElement.querySelectorAll('.titre-doc');

    expect(titres.length).toBe(4);
    expect(titres[0].textContent.trim()).toBe('Résultat du tournoi régional');
  });

  it('devrait générer les liens vers les fichiers PDF', () => {
    const liens = fixture.nativeElement.querySelectorAll('app-button a');

    expect(liens.length).toBe(4);

    expect(liens[0].getAttribute('href')).toBe('/documents/resultat.pdf');
    expect(liens[1].getAttribute('href')).toBe('/documents/championnat.pdf');
    expect(liens[2].getAttribute('href')).toBe('/documents/reunion.pdf');
    expect(liens[3].getAttribute('href')).toBe('/documents/reglement.pdf');
  });

  // -----------------------------------------
  // Cas particuliers
  // -----------------------------------------

  it('devrait fonctionner avec une liste de documents vide', () => {
    mockDocumentService.getDocuments.mockReturnValue(of([]));

    fixture = TestBed.createComponent(ComponentArchiveDocuments);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.documentsModel()).toEqual([]);
    expect(component.docsResultatModel()).toEqual([]);
    expect(component.docsReunionModel()).toEqual([]);
    expect(component.docsDiversModel()).toEqual([]);
  });
});
