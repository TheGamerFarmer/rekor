import 'package:flutter/material.dart';

import 'listevenement.dart';

class EvenementListeCard extends StatelessWidget {
  final Evenement evenement;
  final VoidCallback onTap;

  const EvenementListeCard({
    super.key,
    required this.evenement,
    required this.onTap,
  });

  final Color jaune = const Color(0xFFFFDA1A);

  bool get _estMatch =>
      evenement.type == 'Match amical' || evenement.type == 'Match compétition';

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 15),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: const Color(0xFF303030).withValues(alpha: 0.9),
          borderRadius: BorderRadius.circular(15),
        ),
        child: Row(
          children: [
            // DATE ET HEURE
            Container(
              width: 65,
              padding: const EdgeInsets.symmetric(vertical: 5),
              decoration: const BoxDecoration(
                border: Border(
                  right: BorderSide(color: Colors.white24, width: 2),
                ),
              ),
              child: Column(
                children: [
                  Text(
                    evenement.date,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 25),
                  if (evenement.heureDebut.isNotEmpty)
                    Text(
                      evenement.heureDebut,
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                      ),
                    ),
                ],
              ),
            ),

            const SizedBox(width: 12),

            // CONTENU DE L'ÉVÉNEMENT
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // NOM PERSONNALISÉ POUR TOUS LES TYPES
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              evenement.nom.isNotEmpty
                                  ? evenement.nom
                                  : evenement.type,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: _estMatch ? jaune : Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                              ),
                            ),
                            if (evenement.nom.isNotEmpty &&
                                evenement.type != evenement.nom)
                              Text(
                                evenement.type,
                                style: const TextStyle(
                                  color: Colors.white70,
                                  fontSize: 12,
                                ),
                              ),
                          ],
                        ),
                      ),
                      if (!_estMatch)
                        Icon(_iconeType(), color: Colors.blue, size: 20),
                    ],
                  ),

                  const SizedBox(height: 10),

                  // CONTENU SPÉCIFIQUE AUX MATCHS
                  if (_estMatch) ..._contenuMatch(),

                  // DESCRIPTION DES AUTRES ÉVÉNEMENTS
                  if (!_estMatch) ..._contenuReunionAutres(),

                  const SizedBox(height: 15),

                  // LIEU
                  _lieu(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ICÔNE SELON LE TYPE
  IconData _iconeType() {
    switch (evenement.type) {
      case 'Entraînement':
        return Icons.fitness_center;
      case 'Réunion':
        return Icons.groups;
      default:
        return Icons.event;
    }
  }

  // MATCH : ÉQUIPE 1 / ÉQUIPE 2
  List<Widget> _contenuMatch() {
    return [
      if (evenement.equipe1.isNotEmpty)
        Text(
          evenement.equipe1,
          style: const TextStyle(color: Colors.white, fontSize: 16),
        ),
      const SizedBox(height: 15),
      if (evenement.equipe2.isNotEmpty)
        Text(
          evenement.equipe2,
          style: const TextStyle(color: Colors.white, fontSize: 16),
        ),
    ];
  }

  // DESCRIPTION
  List<Widget> _contenuReunionAutres() {
    return [
      if (evenement.description.isNotEmpty)
        Text(
          evenement.description,
          maxLines: 3,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: Colors.white70, fontSize: 12),
        ),
    ];
  }

  // LIEU + VILLE
  Widget _lieu() {
    final texte = evenement.ville.isEmpty
        ? evenement.lieu
        : '${evenement.lieu}, ${evenement.ville}';

    return Row(
      children: [
        const Icon(Icons.location_on, color: Colors.blue, size: 15),
        Expanded(
          child: Text(
            texte,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Colors.white70, fontSize: 10),
          ),
        ),
      ],
    );
  }
}
