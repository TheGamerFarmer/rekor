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
    expect(component.documentsModel()).toEqual([
      documents[3],
      documents[2],
      documents[1],
      documents[0],
    ]);
  });

  // -----------------------------------------
  // Classement des documents
  // -----------------------------------------

  it('devrait classer les documents de type Résultat', () => {
    expect(component.docsResultatModel()).toEqual([documents[3], documents[0]]);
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

  it('devrait trier les documents du plus récent au plus ancien', () => {
    const unsortedDocuments: DocumentInterface[] = [
      {
        id: 10,
        titre: 'Ancien résultat',
        type: 'Résultat',
        association_name: 'Club de volley',
        upload_date: new Date(2024, 5, 10),
        nom_fichier: 'ancien.pdf',
      },
      {
        id: 11,
        titre: 'Récent résultat',
        type: 'Résultat',
        association_name: 'Club de volley',
        upload_date: new Date(2026, 8, 20),
        nom_fichier: 'recent.pdf',
      },
    ];
    mockDocumentService.getDocuments.mockReturnValue(of(unsortedDocuments));

    fixture = TestBed.createComponent(ComponentArchiveDocuments);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.docsResultatModel().map((document) => document.id)).toEqual([11, 10]);
  });

  // -----------------------------------------
  // Affichage HTML
  // -----------------------------------------

  it('devrait afficher les trois onglets et la catégorie Résultats par défaut', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.document-tabs button');
    const sections = fixture.nativeElement.querySelectorAll('main section');

    expect(tabs.length).toBe(3);
    expect(tabs[0].textContent.trim()).toBe('Résultats');
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
    expect(sections.length).toBe(1);
    expect(sections[0].classList.contains('resultats-section')).toBe(true);
  });

  it('devrait filtrer les documents par Résultats', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.document-tabs button');
    tabs[0].click();
    fixture.detectChanges();

    const resultat = fixture.nativeElement.querySelectorAll('.resultats-container article');
    const sections = fixture.nativeElement.querySelectorAll('main section');

    expect(resultat.length).toBe(2);
    expect(sections.length).toBe(1);
    expect(sections[0].classList.contains('resultats-section')).toBe(true);
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
  });

  it('devrait afficher uniquement les documents Réunions après sélection de l’onglet', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.document-tabs button');
    tabs[1].click();
    fixture.detectChanges();

    const reunions = fixture.nativeElement.querySelectorAll('.reunions-container article');
    const sections = fixture.nativeElement.querySelectorAll('main section');

    expect(reunions.length).toBe(1);
    expect(sections.length).toBe(1);
    expect(sections[0].classList.contains('reunions-section')).toBe(true);
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('devrait afficher uniquement les documents Autres après sélection de l’onglet', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.document-tabs button');
    tabs[2].click();
    fixture.detectChanges();

    const divers = fixture.nativeElement.querySelectorAll('.autres-container article');
    const sections = fixture.nativeElement.querySelectorAll('main section');

    expect(divers.length).toBe(1);
    expect(sections.length).toBe(1);
    expect(sections[0].classList.contains('autres-section')).toBe(true);
    expect(tabs[2].getAttribute('aria-pressed')).toBe('true');
  });

  it('devrait afficher les titres des documents', () => {
    const titres = fixture.nativeElement.querySelectorAll('.titre-doc');

    expect(titres.length).toBe(2);
    expect(titres[0].textContent.trim()).toBe('Résultat du championnat');
  });

  it('devrait afficher au maximum dix documents par page', () => {
    const manyDocuments: DocumentInterface[] = Array.from({ length: 12 }, (_, index) => ({
      id: 100 + index,
      titre: `Résultat ${index + 1}`,
      type: 'Résultat',
      association_name: 'Club de volley',
      upload_date: new Date(2026, 0, index + 1),
      nom_fichier: `resultat-${index + 1}.pdf`,
    }));
    mockDocumentService.getDocuments.mockReturnValue(of(manyDocuments));

    fixture = TestBed.createComponent(ComponentArchiveDocuments);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.document-resultat').length).toBe(10);

    const nextButton = fixture.nativeElement.querySelector(
      '.pagination-next button',
    ) as HTMLButtonElement;
    nextButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.document-resultat').length).toBe(2);

    const previousButton = fixture.nativeElement.querySelector(
      '.pagination-previous button',
    ) as HTMLButtonElement;
    previousButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.document-resultat').length).toBe(10);

    const pageTwoButton = fixture.nativeElement.querySelector(
      '.pagination-page:nth-child(2) button',
    ) as HTMLButtonElement;
    pageTwoButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.document-resultat').length).toBe(2);
  });

  it('devrait afficher l’année sous le jour et le mois', () => {
    const date = fixture.nativeElement.querySelector('.document-date');

    expect(date.querySelector('strong').textContent.trim()).toBe('5');
    expect(date.querySelector('span:not(.document-year)').textContent.trim()).toBe('Avr');
    expect(date.querySelector('.document-year').textContent.trim()).toBe('2026');
  });

  it('devrait générer les liens vers les fichiers PDF', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.document-tabs button');
    tabs[1].click();
    fixture.detectChanges();

    const liens = fixture.nativeElement.querySelectorAll('app-button a');

    expect(liens.length).toBe(1);

    expect(liens[0].getAttribute('href')).toBe('/documents/reunion.pdf');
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
