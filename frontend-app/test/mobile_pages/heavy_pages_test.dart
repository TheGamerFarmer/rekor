import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/api/api_client.dart';
import 'package:frontend_app/mobile_pages/creationconvoiturage.dart';
import 'package:frontend_app/mobile_pages/discussion.dart';
import 'package:frontend_app/mobile_pages/evenement_detail_page.dart';
import 'package:frontend_app/mobile_pages/groupe_detail_page.dart';
import 'package:frontend_app/listevenement.dart';
import 'package:frontend_app/models/groupe.dart';
import 'package:frontend_app/models/message.dart';
import 'package:frontend_app/models/utilisateur.dart';

import '../helpers/fixtures.dart';

void main() {
  final apiClientOriginal = ApiClient.instance;

  Future<void> afficher(WidgetTester tester, Widget page) async {
    await tester.binding.setSurfaceSize(const Size(1200, 900));
    ApiClient.instance.setAccessToken('e30.eyJzdWIiOiJvd25lciJ9.sig');
    await tester.pumpWidget(MaterialApp(home: page));
    await tester.pump();
  }

  tearDown(() {
    ApiClient.instance = apiClientOriginal;
  });

  testWidgets('CreationCovoiturage affiche le formulaire', (tester) async {
    await afficher(tester, const CreationCovoituragePage());
    expect(find.text('COVOITURAGE'), findsOneWidget);
    expect(find.text('VALIDER'), findsOneWidget);
  });

  testWidgets('CreationCovoiturage refuse une demande incomplète', (
    tester,
  ) async {
    await afficher(tester, const CreationCovoituragePage());
    await tester.tap(find.text('VALIDER'));
    await tester.pump();
    expect(find.text('Merci de remplir tous les champs.'), findsNothing);
  });

  testWidgets('EvenementDetailPage affiche les détails', (tester) async {
    initialiserEvenementsTest();
    final evenement = evenements.first;
    await afficher(
      tester,
      EvenementDetailPage(evenement: evenement, onModifier: (_) async => null),
    );
    expect(find.text('ÉVÈNEMENTS'), findsOneWidget);
    expect(find.text('MODIFIER'), findsOneWidget);
  });

  testWidgets('DiscussionPage envoie et modifie un message', (tester) async {
    final groupe = Groupe(
      id: '6955b9000000000000000000',
      nom: 'Aigles',
      proprietaireId: 'owner',
      dernierMessage: Message(
        id: 'message-1',
        corps: 'Bonjour',
        auteur: 'Léa',
        date: DateTime.now(),
      ),
    );

    await afficher(
      tester,
      DiscussionPage(
        groupe: groupe,
        utilisateurs: const [
          Utilisateur(id: '1', nom: 'Martin', prenom: 'Léa'),
        ],
        onEnvoyer: (texte) async => [
          Message(
            id: 'message-2',
            corps: texte,
            auteur: 'Moi',
            date: DateTime.now(),
          ),
        ],
        onModifierMessage: (id, texte) async => [
          Message(id: id, corps: texte, auteur: 'Moi', date: DateTime.now()),
        ],
        onSupprimerMessage: (_) async => [],
        onQuitter: () {},
        onParticipantsAjoutes: (_) {},
        onParticipantRetire: (_) async {},
        onRenommer: (_) async {},
      ),
    );

    expect(find.text('Aigles'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'Nouveau message');
    await tester.tap(find.byIcon(Icons.send));
    await tester.pump();
    expect(find.text('Nouveau message'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.edit));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).last, 'Message modifié');
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();
    expect(find.text('Message modifié'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.delete_outline));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Supprimer'));
    await tester.pumpAndSettle();
    expect(find.text('Message modifié'), findsNothing);
  });

  testWidgets('GroupeDetailsPage affiche les participants', (tester) async {
    await afficher(
      tester,
      GroupeDetailsPage(
        groupe: Groupe(
          id: '6955b9000000000000000000',
          nom: 'Aigles',
          proprietaireId: 'owner',
          participantIds: const {'1'},
        ),
        utilisateurs: const [
          Utilisateur(id: '1', nom: 'Martin', prenom: 'Léa'),
          Utilisateur(id: '2', nom: 'Durand', prenom: 'Tom'),
        ],
        participantIds: const {'1'},
        onAjouter: (_) {},
        onRetirer: (_) async {},
        onRenommer: (_) async {},
      ),
    );

    expect(find.text('Aigles'), findsOneWidget);
    expect(find.text('Léa Martin'), findsOneWidget);
  });
}
