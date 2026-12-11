import 'package:flutter/material.dart';

import '../layouts/main_layout.dart';
import '../../convoiturage.dart'; // pour utilisateurActuel
import '../../listevenement.dart'; // liste globale des évènements
import '../../services/evenement_api.dart';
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
  static const _parPage = 4; // NOUVEAU : évènements par page

  late final Future<void> _futur;
  int _page = 0; // NOUVEAU : page affichée (0 = la première)

  @override
  void initState() {
    super.initState();
    _futur = chargerEvenements(); // rechargé à chaque ouverture de l'accueil
  }

  bool _estMatch(Evenement e) => e.type.toLowerCase().contains('match');

  void _afficherJour(DateTime jour, List<Evenement> evts) {
    showDialog(
      context: context,
      builder: (_) => Dialog(
        backgroundColor: const Color(0xFF1C1C1E),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(25)),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (int i = 0; i < evts.length; i++) ...[
                  if (i > 0) const Divider(height: 28, color: Colors.white24),
                  _detailEvenement(evts[i]),
                ],
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text(
                      'Fermer',
                      style: TextStyle(color: _jaune),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _detailEvenement(Evenement e) {
    final couleur = _estMatch(e) ? _jaune : _bleu;

    Widget ligne(IconData icone, String texte) => Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        children: [
          Icon(icone, size: 16, color: Colors.white70),
          const SizedBox(width: 8),
          Flexible(
            child: Text(texte, style: const TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
          decoration: BoxDecoration(
            color: couleur,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            e.type.replaceAll('-', ' ').toUpperCase(),
            style: TextStyle(
              color: _estMatch(e) ? Colors.black : Colors.white,
              fontSize: 10,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          e.nom,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 20,
            fontWeight: FontWeight.bold,
          ),
        ),
        ligne(Icons.event, e.date),
        ligne(Icons.schedule, '${e.heureDebut} - ${e.heureFin}'),
        ligne(Icons.location_on, e.lieu),
        if (e.description.isNotEmpty) ligne(Icons.notes, e.description),
      ],
    );
  }

  DateTime _jourSeul(Evenement e) =>
      DateTime(e.dateTime.year, e.dateTime.month, e.dateTime.day);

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

            FutureBuilder<void>(
              future: _futur,
              builder: (context, snap) {
                if (snap.connectionState != ConnectionState.done) {
                  return const CircularProgressIndicator();
                }
                if (snap.hasError) {
                  return Container(
                    padding: const EdgeInsets.all(12),
                    color: const Color(0xFF1E1E1E),
                    child: Text(
                      'Impossible de charger les évènements\n${snap.error}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.white),
                    ),
                  );
                }

                // Prochains évènements, du plus proche au plus lointain
                final prochains =
                    evenements.where((e) => !e.estTermine).toList()
                      ..sort((a, b) => a.dateTime.compareTo(b.dateTime));

                // NOUVEAU : calcul des pages
                final nbPages = (prochains.length / _parPage).ceil();
                // Si la liste a rétréci, on reste dans les limites
                final page = nbPages == 0 ? 0 : _page.clamp(0, nbPages - 1);
                final affiches = prochains.skip(page * _parPage).take(_parPage);

                // Calendrier : uniquement les évènements où je suis présente
                final mesEvenements = evenements.where(
                  (e) => e.estPresent(utilisateurActuel),
                );
                final matchs = mesEvenements
                    .where(_estMatch)
                    .map(_jourSeul)
                    .toSet();
                final autres = mesEvenements
                    .where((e) => !_estMatch(e))
                    .map(_jourSeul)
                    .toSet();

                return Column(
                  children: [
                    Calendrier(
                      matchs: matchs,
                      entrainements: autres,
                      onJourTape: (jour) => _afficherJour(
                        jour,
                        mesEvenements
                            .where((e) => _jourSeul(e) == jour)
                            .toList(),
                      ),
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'PROCHAINS ÉVÈNEMENTS',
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

                    for (final e in affiches)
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
                          onChanged: (present) async {
                            setState(
                              () =>
                                  e.definirPresence(utilisateurActuel, present),
                            );
                            try {
                              await EvenementApi.participer(e.id, present);
                            } catch (err) {
                              if (!mounted || !context.mounted) return;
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

                    // NOUVEAU : flèches de pagination (seulement si > 1 page)
                    if (nbPages > 1)
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          IconButton(
                            tooltip: 'Page précédente',
                            icon: const Icon(Icons.chevron_left),
                            color: Colors.white,
                            disabledColor: Colors.white24,
                            onPressed: page > 0
                                ? () => setState(() => _page = page - 1)
                                : null,
                          ),
                          Text(
                            '${page + 1} / $nbPages',
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          IconButton(
                            tooltip: 'Page suivante',
                            icon: const Icon(Icons.chevron_right),
                            color: Colors.white,
                            disabledColor: Colors.white24,
                            onPressed: page < nbPages - 1
                                ? () => setState(() => _page = page + 1)
                                : null,
                          ),
                        ],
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
