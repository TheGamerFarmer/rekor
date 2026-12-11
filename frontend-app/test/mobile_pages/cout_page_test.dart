import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/convoiturage.dart';
import 'package:frontend_app/listevenement.dart';
import 'package:frontend_app/mobile_pages/cout_page.dart';

Evenement _evenement() => Evenement(
  nom: 'Entraînement',
  date: 'Demain',
  dateTime: DateTime(2026, 12, 12),
  heureDebut: '18:00',
  heureFin: '20:00',
  lieu: 'Gymnase',
  ville: 'Gières',
  equipe1: '',
  equipe2: '',
  arbitre: '',
  presents: [],
  absents: [],
);

Covoiturage _trajet({
  required String id,
  required String conducteur,
  Map<String, int>? passagers,
  Map<String, StatutPaiement>? paiements,
}) => Covoiturage(
  id: id,
  evenement: _evenement(),
  lieuDepart: 'Gare',
  lieuArrivee: 'Gymnase',
  heureDepart: '17:00',
  heureArrivee: '18:00',
  carburant: 'ESSENCE',
  placesTotales: 4,
  coutTotal: 20,
  conducteur: conducteur,
  date: DateTime(2026, 12, 12),
  passagers: passagers,
  paiements: paiements,
);

Future<void> _afficher(WidgetTester tester, List<Covoiturage> trajets) async {
  CovoiturageRepository.liste
    ..clear()
    ..addAll(trajets);
  await tester.binding.setSurfaceSize(const Size(900, 900));
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: SingleChildScrollView(
          child: StatefulBuilder(
            builder: (context, setState) =>
                MesCoutsView(onChange: () => setState(() {})),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  tearDown(() => CovoiturageRepository.liste.clear());

  testWidgets('affiche les deux états vides sans covoiturage', (tester) async {
    await _afficher(tester, []);

    expect(find.text('Tu ne dois rien pour le moment.'), findsOneWidget);
    expect(
      find.text('Personne ne te doit d’argent pour le moment.'),
      findsOneWidget,
    );
  });

  testWidgets('déclare puis confirme le paiement d’une dette', (tester) async {
    final dette = _trajet(
      id: 'debt',
      conducteur: 'Alex',
      passagers: const {utilisateurActuel: 2},
    );
    var changements = 0;
    CovoiturageRepository.liste
      ..clear()
      ..add(dette);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: StatefulBuilder(
              builder: (context, setState) => MesCoutsView(
                onChange: () {
                  changements++;
                  setState(() {});
                },
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Total à rembourser : 8.00 €'), findsOneWidget);
    expect(find.text('À PAYER'), findsOneWidget);
    await tester.tap(find.text('J’AI PAYÉ'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('NON'));
    await tester.pumpAndSettle();
    expect(dette.statutPaiement(utilisateurActuel), StatutPaiement.aPayer);
    expect(changements, 0);

    await tester.tap(find.text('J’AI PAYÉ'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OUI'));
    await tester.pumpAndSettle();
    expect(dette.statutPaiement(utilisateurActuel), StatutPaiement.enAttente);
    expect(changements, 1);
    expect(find.text('EN ATTENTE'), findsOneWidget);
    expect(find.text('En attente de la validation de Alex.'), findsOneWidget);
  });

  testWidgets('affiche les créances et permet de valider un virement', (
    tester,
  ) async {
    final trajet = _trajet(
      id: 'claim',
      conducteur: utilisateurActuel,
      passagers: const {'Léa': 1, 'Tom': 2},
      paiements: {'Léa': StatutPaiement.enAttente},
    );
    var changements = 0;
    CovoiturageRepository.liste
      ..clear()
      ..add(trajet);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: StatefulBuilder(
              builder: (context, setState) => MesCoutsView(
                onChange: () {
                  changements++;
                  setState(() {});
                },
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Total à recevoir : 12.00 €'), findsOneWidget);
    expect(find.text('NON PAYÉ'), findsOneWidget);
    expect(find.text('À VALIDER'), findsOneWidget);
    await tester.tap(find.text('VALIDER'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OUI'));
    await tester.pumpAndSettle();
    expect(trajet.statutPaiement('Léa'), StatutPaiement.valide);
    expect(changements, 1);
    expect(find.text('PAYÉ'), findsOneWidget);
  });
}
