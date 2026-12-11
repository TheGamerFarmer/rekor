import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/mobile_pages/actualites_page.dart';
import 'package:frontend_app/models/actualite.dart';

final _actualitesTest = [
  Actualite(
    id: '1',
    titre: 'Belle victoire de l\'équipe 1 à domicile',
    resume: 'Une belle performance collective.',
    corps:
        'Samedi dernier, l\'équipe 1 s\'est imposée 3 sets à 0 devant son public. '
        'Une belle performance collective, avec un service très solide en début de match. '
        'Prochain rendez-vous le week-end du 13 décembre.',
    date: DateTime(2026, 11, 22),
  ),
  Actualite(
    id: '2',
    titre: 'Soirée du club : réservez la date',
    resume: 'La soirée annuelle du club approche.',
    corps: 'Rendez-vous pour la soirée du club.',
    date: DateTime(2026, 11, 20),
  ),
  Actualite(
    id: '3',
    titre: 'Changement d\'horaire des entraînements',
    resume: 'Les horaires évoluent.',
    corps: 'Consultez les nouveaux horaires.',
    date: DateTime(2026, 11, 18),
  ),
  Actualite(
    id: '4',
    titre: 'Les licences 2026-2027 sont ouvertes',
    resume: 'Les inscriptions sont ouvertes.',
    corps: 'Inscrivez-vous dès maintenant.',
    date: DateTime(2026, 11, 16),
  ),
];

Future<List<Actualite>> _chargerActualitesTest() async => _actualitesTest;

void main() {
  testWidgets('affiche les actualités passées triées', (tester) async {
    await tester.binding.setSurfaceSize(const Size(1200, 1100));
    await tester.pumpWidget(
      MaterialApp(
        home: ActualitesPage(chargerActualites: _chargerActualitesTest),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('ACTUALITÉS'), findsOneWidget);
    await tester.tap(find.text('Voir les actualités passées (4)'));
    await tester.pumpAndSettle();

    expect(
      find.text('Belle victoire de l\'équipe 1 à domicile'),
      findsOneWidget,
    );
    expect(find.text('Soirée du club : réservez la date'), findsOneWidget);
    expect(
      find.text('Changement d\'horaire des entraînements'),
      findsOneWidget,
    );
    expect(find.text('Les licences 2026-2027 sont ouvertes'), findsOneWidget);
    expect(find.text('22/11/2026'), findsOneWidget);
    expect(find.text('20/11/2026'), findsOneWidget);

    final actualiteLaPlusRecente = tester.getTopLeft(
      find.text('Belle victoire de l\'équipe 1 à domicile'),
    );
    final actualiteSuivante = tester.getTopLeft(
      find.text('Soirée du club : réservez la date'),
    );
    expect(actualiteLaPlusRecente.dy, lessThan(actualiteSuivante.dy));
  });

  testWidgets('ouvre une actualité pour lire son contenu complet', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(1200, 1100));
    await tester.pumpWidget(
      MaterialApp(
        home: ActualitesPage(chargerActualites: _chargerActualitesTest),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Voir les actualités passées (4)'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Belle victoire de l\'équipe 1 à domicile'));
    await tester.pumpAndSettle();

    final bottomSheet = find.byType(BottomSheet);
    expect(
      find.descendant(
        of: bottomSheet,
        matching: find.text('Belle victoire de l\'équipe 1 à domicile'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: bottomSheet,
        matching: find.text(
          'Samedi dernier, l\'équipe 1 s\'est imposée 3 sets à 0 devant son public. '
          'Une belle performance collective, avec un service très solide en début de match. '
          'Prochain rendez-vous le week-end du 13 décembre.',
        ),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: bottomSheet,
        matching: find.text('dimanche 22 novembre 2026'),
      ),
      findsOneWidget,
    );

    Navigator.of(tester.element(bottomSheet)).pop();
    await tester.pumpAndSettle();
    expect(find.text('ACTUALITÉS'), findsOneWidget);
  });

  testWidgets('affiche une actualité à venir sans résumé', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: ActualitesPage(
          chargerActualites: () async => [
            Actualite(
              id: 'future',
              titre: 'Prochain rendez-vous',
              resume: '',
              corps: 'Rendez-vous au gymnase.',
              date: DateTime.now().add(const Duration(days: 3)),
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Prochain rendez-vous'), findsOneWidget);
    expect(find.text('Rendez-vous au gymnase.'), findsOneWidget);
    expect(find.text('À LA UNE'), findsOneWidget);
  });

  testWidgets('affiche un état vide et permet de réessayer après une erreur', (
    tester,
  ) async {
    var appels = 0;
    Future<List<Actualite>> charger() async {
      appels++;
      if (appels == 1) throw StateError('service indisponible');
      return [];
    }

    await tester.pumpWidget(
      MaterialApp(home: ActualitesPage(chargerActualites: charger)),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('service indisponible'), findsOneWidget);

    await tester.tap(find.text('Réessayer'));
    await tester.pumpAndSettle();
    expect(find.text('Aucune actualité pour le moment.'), findsOneWidget);
    expect(appels, 2);
  });
}
