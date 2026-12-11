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

  static const Color _jaune = Color(0xFFFFDA1A);
  static const Color _bleu = Color(0xFF4C8DFF);

  static const _mois = [
    'JANV.',
    'FÉVR.',
    'MARS',
    'AVR.',
    'MAI',
    'JUIN',
    'JUIL.',
    'AOÛT',
    'SEPT.',
    'OCT.',
    'NOV.',
    'DÉC.',
  ];

  bool get _estMatch =>
      evenement.type == 'Match amical' || evenement.type == 'Match compétition';

  // Jaune pour les matchs, bleu pour le reste
  Color get _accent => _estMatch ? _jaune : _bleu;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 14),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: const Color(0xFF303030).withValues(alpha: 0.92),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white10),
          boxShadow: const [
            BoxShadow(
              color: Colors.black38,
              blurRadius: 10,
              offset: Offset(0, 4),
            ),
          ],
        ),
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Barre de couleur selon le type
              Container(width: 5, color: _accent),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _blocDate(),
                      const SizedBox(width: 14),
                      Expanded(child: _contenu()),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // JOUR + MOIS + HEURE
  Widget _blocDate() {
    final dt = evenement.dateTime;

    return Container(
      width: 58,
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(
        color: _accent.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _accent.withValues(alpha: 0.5)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '${dt.day}',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.bold,
              height: 1,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            _mois[dt.month - 1],
            style: TextStyle(
              color: _accent,
              fontSize: 10,
              fontWeight: FontWeight.bold,
            ),
          ),
          // L'heure n'est affichée que si elle est connue
          if (evenement.heureDebut.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(width: 24, height: 1, color: Colors.white24),
            const SizedBox(height: 8),
            Text(
              evenement.heureDebut,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _contenu() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            _badge(),
            const Spacer(),
            const Icon(Icons.chevron_right, color: Colors.white38, size: 20),
          ],
        ),
        const SizedBox(height: 10),
        if (_estMatch) _equipes() else ..._detailsAutre(),
        const SizedBox(height: 10),
        _lieu(),
      ],
    );
  }

  // Pastille du type
  Widget _badge() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: _accent.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(_iconeType(), size: 14, color: _accent),
          const SizedBox(width: 5),
          Text(
            evenement.type,
            style: TextStyle(
              color: _accent,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  IconData _iconeType() {
    switch (evenement.type) {
      case 'Entraînement':
        return Icons.fitness_center;
      case 'Réunion':
        return Icons.groups;
      case 'Match amical':
      case 'Match compétition':
        return Icons.sports_volleyball;
      default: // Autres
        return Icons.event;
    }
  }

  // MATCH : équipe 1  VS  équipe 2
  Widget _equipes() {
    return Row(
      children: [
        Expanded(
          child: Text(
            evenement.equipe1,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 8),
          child: Text(
            'VS',
            style: TextStyle(
              color: _jaune,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        Expanded(
          child: Text(
            evenement.equipe2,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.right,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );
  }

  // ENTRAÎNEMENT / RÉUNION / AUTRES : nom + description (si elle existe)
  List<Widget> _detailsAutre() {
    final aDescription = evenement.description.trim().isNotEmpty;
    // On évite de répéter le type (ex. anciens événements nommés "Entraînement")
    final aNom =
        evenement.nom.trim().isNotEmpty &&
        evenement.nom.trim() != evenement.type;

    return [
      if (aNom)
        Text(
          evenement.nom,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.bold,
          ),
        ),
      if (aNom && aDescription) const SizedBox(height: 4),
      if (aDescription)
        Text(
          evenement.description,
          maxLines: 2,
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
        const Icon(Icons.location_on, color: _bleu, size: 15),
        const SizedBox(width: 4),
        Expanded(
          child: Text(
            texte,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Colors.white70, fontSize: 11),
          ),
        ),
      ],
    );
  }
}
