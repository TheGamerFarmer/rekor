import 'package:flutter/material.dart';

import '../layouts/main_layout.dart';
import '../../convoiturage.dart'; // pour utilisateurActuel
import '../../listevenement.dart'; // liste globale des évènements
import '../../services/evenement_api.dart'; // NOUVEAU
import '../widgets/calendrier.dart';
import '../widgets/evenement_card.dart';

class MyHomePage extends StatefulWidget {
  const MyHomePage({super.key, required this.title});

  final String title;

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

class _MyHomePageState extends State<MyHomePage> {
  static const _jaune = Color(0xFFFFD60A);
  static const _bleu = Color(0xFF2556C4);

  // Chargement des évènements depuis l'API (une seule fois)
  late final Future<void> _futur;

  @override
  void initState() {
    super.initState();
    _futur = chargerEvenements(); // plus de test sur isEmpty
  }

  bool _estMatch(Evenement e) => e.type.toLowerCase().contains('match');

  @override
  Widget build(BuildContext context) {
    return MainLayout(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            const SizedBox(height: 130),
            const Text(
              'Gières Volley ball Club',
              style: TextStyle(
                color: Colors.white,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 24),

            // Tout ce qui dépend des évènements est dans le FutureBuilder
            FutureBuilder<void>(
              future: _futur,
              builder: (context, snap) {
                if (snap.connectionState != ConnectionState.done) {
                  return const CircularProgressIndicator();
                }
                if (snap.hasError) {
                  debugPrint('Erreur évènements : ${snap.error}');
                  return Text(
                    'Impossible de charger les évènements\n${snap.error}',
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.white70),
                  );
                }

                // Prochains évènements (non terminés), du plus proche au plus lointain
                final prochains =
                    evenements.where((e) => !e.estTermine).toList()
                      ..sort((a, b) => a.dateTime.compareTo(b.dateTime));

                // Uniquement les évènements où l'utilisateur est présent
                final mesEvenements = evenements.where(
                  (e) => e.estPresent(utilisateurActuel),
                );

                DateTime jourSeul(Evenement e) =>
                    DateTime(e.dateTime.year, e.dateTime.month, e.dateTime.day);

                final matchs = mesEvenements
                    .where(_estMatch)
                    .map(jourSeul)
                    .toSet();
                final autres = mesEvenements
                    .where((e) => !_estMatch(e))
                    .map(jourSeul)
                    .toSet();
                return Column(
                  children: [
                    Calendrier(matchs: matchs, entrainements: autres),
                    const SizedBox(height: 24),
                    const Text(
                      'PROCHAIN ÉVÈNEMENT',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),

                    if (prochains.isEmpty)
                      const Text(
                        'Aucun évènement à venir.',
                        style: TextStyle(color: Colors.white70),
                      ),

                    // On affiche les prochains évènements
                    for (final e in prochains)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: EvenementCard(
                          key: ObjectKey(e),
                          titre: e.nom,
                          date: e.date,
                          horaire: '${e.heureDebut} - ${e.heureFin}',
                          lieu: e.lieu,
                          couleurFond: _estMatch(e) ? _jaune : _bleu,
                          couleurTexte: _estMatch(e)
                              ? Colors.black
                              : Colors.white,
                          couleurAccent: _estMatch(e) ? _bleu : _jaune,
                          present: e.estPresent(utilisateurActuel),
                          // Bascule : mise à jour locale, puis appel API.
                          // Si l'API échoue, on annule le changement.
                          onChanged: (present) async {
                            setState(
                              () =>
                                  e.definirPresence(utilisateurActuel, present),
                            );
                            try {
                              await EvenementApi.participer(e.id, present);
                            } catch (err) {
                              if (!mounted) return;
                              setState(
                                () => e.definirPresence(
                                  utilisateurActuel,
                                  !present,
                                ),
                              );
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    err.toString().contains('403')
                                        ? 'Tu ne peux pas participer à cet évènement avec ton rôle.'
                                        : '$err',
                                  ),
                                ),
                              );
                            }
                          },
                        ),
                      ),
                  ],
                );
              },
            ),

            const SizedBox(height: 130),
          ],
        ),
      ),
    );
  }
}
