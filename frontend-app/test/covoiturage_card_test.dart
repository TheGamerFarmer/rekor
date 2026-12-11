import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/convoiturage.dart';
import 'package:frontend_app/covoiturage_card.dart';
import 'package:frontend_app/listevenement.dart';

Covoiturage _covoiturage({int placesTotales = 3, Map<String, int>? passagers}) {
  final evenement = Evenement(
    id: 'event-1',
    nom: 'Match amical',
    date: 'Demain',
    dateTime: DateTime(2026, 12, 12),
    heureDebut: '14:00',
    heureFin: '16:00',
    lieu: 'Gymnase',
    ville: 'Gières',
    equipe1: 'Aigles',
    equipe2: 'Tigres',
    arbitre: '',
    presents: [],
    absents: [],
  );
  return Covoiturage(
    id: 'ride-1',
    evenement: evenement,
    lieuDepart: 'Gare de Grenoble',
    lieuArrivee: 'Gymnase',
    heureDepart: '13:00',
    heureArrivee: '14:00',
    carburant: 'ESSENCE',
    placesTotales: placesTotales,
    coutTotal: 80,
    conducteur: 'Alex',
    date: DateTime(2026, 12, 12),
    passagers: passagers,
  );
}

void main() {
  testWidgets(
    'affiche le trajet et permet de choisir puis annuler des places',
    (tester) async {
      final covoiturage = _covoiturage();
      var changements = 0;
      await tester.binding.setSurfaceSize(const Size(1000, 900));
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: CovoiturageCard(
                covoiturage: covoiturage,
                onChange: () => changements++,
              ),
            ),
          ),
        ),
      );

      expect(find.text('12 décembre 2026'), findsOneWidget);
      expect(find.text('Match amical'), findsOneWidget);
      expect(find.text('Conducteur : Alex'), findsOneWidget);
      expect(find.text('3 places'), findsOneWidget);
      expect(find.text('Gare de Grenoble'), findsOneWidget);
      expect(find.text('Gymnase'), findsWidgets);

      await tester.tap(find.byIcon(Icons.add));
      await tester.pump();
      expect(find.text('2'), findsOneWidget);
      expect(find.textContaining('20.00 € / personne'), findsOneWidget);
      expect(find.text('Total à rembourser : 40.00 €'), findsOneWidget);

      await tester.tap(find.text('S’INSCRIRE'));
      await tester.pump();
      expect(covoiturage.passagers[utilisateurActuel], 2);
      expect(covoiturage.placesDisponibles, 1);
      expect(changements, 1);
      expect(find.text('1 place'), findsOneWidget);

      await tester.tap(find.text('ANNULER'));
      await tester.pump();
      expect(covoiturage.passagers.containsKey(utilisateurActuel), isFalse);
      expect(covoiturage.placesDisponibles, 3);
      expect(changements, 2);
      expect(find.text('S’INSCRIRE'), findsOneWidget);
    },
  );

  testWidgets('bloque une réservation lorsque toutes les places sont prises', (
    tester,
  ) async {
    final covoiturage = _covoiturage(
      placesTotales: 2,
      passagers: const {'Léa': 2},
    );
    var changements = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: CovoiturageCard(
            covoiturage: covoiturage,
            onChange: () => changements++,
          ),
        ),
      ),
    );

    expect(find.text('COMPLET'), findsOneWidget);
    await tester.tap(find.text('COMPLET'));
    await tester.pump();
    expect(covoiturage.passagers.containsKey(utilisateurActuel), isFalse);
    expect(changements, 0);
  });

  testWidgets('limite les places choisies au nombre disponible', (
    tester,
  ) async {
    final covoiturage = _covoiturage(placesTotales: 2);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: CovoiturageCard(covoiturage: covoiturage, onChange: () {}),
        ),
      ),
    );

    await tester.tap(find.byIcon(Icons.add));
    await tester.pump();
    expect(find.text('2'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.add));
    await tester.pump();
    expect(find.text('2'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
