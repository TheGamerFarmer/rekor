import 'package:flutter/material.dart';

import 'listevenement.dart';

class EvenementCard extends StatelessWidget {
  final Evenement evenement;

  const EvenementCard({super.key, required this.evenement});

  final Color jaune = const Color(0xFFFFDA1A);

  bool get _estMatch =>
      evenement.type == 'Match amical' || evenement.type == 'Match compétition';

  // La description s'affiche pour tous les types, dès qu'elle n'est pas vide
  bool get _aDescription => evenement.description.trim().isNotEmpty;

  // L'heure n'est connue que si le back l'a renvoyée
  bool get _aHeure => evenement.heureDebut.isNotEmpty;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF303030).withValues(alpha: 0.85),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white10),
      ),
      child: SingleChildScrollView(
        child: _estMatch ? _pageMatch() : _pageAutre(),
      ),
    );
  }

  // =====================================================
  //                    PAGE MATCH
  // =====================================================
  Widget _pageMatch() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // IMAGE ET INFORMATIONS
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 5,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(22),
                child: Image.asset(
                  'public/img/event.png',
                  height: 160,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) {
                    return Container(
                      height: 160,
                      color: Colors.black26,
                      child: const Icon(
                        Icons.sports_volleyball,
                        size: 60,
                        color: Colors.white,
                      ),
                    );
                  },
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              flex: 5,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    evenement.nom,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _information(
                    Icons.calendar_today,
                    evenement.date,
                    _aHeure
                        ? '${evenement.heureDebut}-${evenement.heureFin}'
                        : '',
                  ),
                  const SizedBox(height: 12),
                  _information(
                    Icons.location_on,
                    evenement.lieu,
                    evenement.ville,
                  ),
                  const SizedBox(height: 15),
                  const Row(
                    children: [
                      Icon(Icons.groups, color: Colors.blue, size: 18),
                      SizedBox(width: 5),
                      Flexible(
                        child: Text(
                          'Équipes participantes',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    evenement.equipe1,
                    style: const TextStyle(color: Colors.white, fontSize: 10),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    evenement.equipe2,
                    style: const TextStyle(color: Colors.white, fontSize: 10),
                  ),
                ],
              ),
            ),
          ],
        ),

        const SizedBox(height: 22),

        // MATCH
        const Text(
          'Match',
          style: TextStyle(
            fontFamily: 'Poppins',
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 15,
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: _equipe(evenement.equipe1)),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Text('VS', style: TextStyle(color: jaune, fontSize: 11)),
            ),
            Expanded(child: _equipe(evenement.equipe2)),
          ],
        ),

        const SizedBox(height: 18),

        // JOUEURS ET ARBITRE
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Joueurs',
              style: TextStyle(
                fontFamily: 'Poppins',
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 15,
              ),
            ),
            OutlinedButton(
              onPressed: () {},
              style: OutlinedButton.styleFrom(
                foregroundColor: jaune,
                side: BorderSide(color: jaune),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 5,
                ),
                minimumSize: Size.zero,
              ),

              child: const Text('Arbitre', style: TextStyle(fontSize: 11)),
            ),
          ],
        ),
        Text(
          evenement.arbitre,
          style: const TextStyle(color: Colors.white54, fontSize: 10),
        ),

        const SizedBox(height: 10),

        ..._presences(),

        const SizedBox(height: 75),
      ],
    );
  }

  // =====================================================
  //        PAGE ENTRAÎNEMENT / RÉUNION / AUTRES
  // =====================================================
  Widget _pageAutre() {
    final duree = _duree();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // EN-TÊTE : icône + titre
        Row(
          children: [
            Container(
              width: 54,
              height: 54,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.blue.withValues(alpha: 0.15),
                border: Border.all(color: Colors.blue, width: 1.5),
              ),
              child: Icon(_iconeType(), color: Colors.blue, size: 28),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    evenement.type,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  // Nom de l'événement (sauf s'il répète le type)
                  if (evenement.nom.trim().isNotEmpty &&
                      evenement.nom.trim() != evenement.type)
                    Text(
                      evenement.nom,
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 13,
                        color: jaune,
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),

        const SizedBox(height: 18),
        const Divider(color: Color(0xFF444444), height: 1),
        const SizedBox(height: 18),

        // INFOS EN LIGNES PLEINE LARGEUR
        _ligneInfo(Icons.calendar_today, evenement.date),

        // Heure : uniquement si elle est connue
        if (_aHeure) ...[
          const SizedBox(height: 12),
          _ligneInfo(
            Icons.access_time,
            '${evenement.heureDebut} - ${evenement.heureFin}'
            '${duree.isEmpty ? '' : '  ($duree)'}',
          ),
        ],

        const SizedBox(height: 12),
        _ligneInfo(
          Icons.location_on,
          evenement.ville.isEmpty
              ? evenement.lieu
              : '${evenement.lieu}\n${evenement.ville}',
        ),

        // DESCRIPTION (tous les types, si elle n'est pas vide)
        if (_aDescription) ...[
          const SizedBox(height: 18),
          const Divider(color: Color(0xFF444444), height: 1),
          const SizedBox(height: 18),
          const Text(
            'Description',
            style: TextStyle(
              fontFamily: 'Poppins',
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 15,
            ),
          ),
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.05),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              evenement.description,
              style: const TextStyle(
                fontFamily: 'Poppins',
                color: Colors.white70,
                fontSize: 12,
                height: 1.4,
              ),
            ),
          ),
        ],

        const SizedBox(height: 18),
        const Divider(color: Color(0xFF444444), height: 1),
        const SizedBox(height: 18),

        // PARTICIPANTS
        const Text(
          'Participants',
          style: TextStyle(
            fontFamily: 'Poppins',
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 15,
          ),
        ),
        const SizedBox(height: 10),

        ..._presences(),

        const SizedBox(height: 75),
      ],
    );
  }

  // =====================================================
  //                    OUTILS
  // =====================================================

  // Présents + absents (commun à toutes les pages)
  List<Widget> _presences() {
    return [
      _titreListe(
        'Présents',
        evenement.presents.length,
        Colors.greenAccent,
        Icons.check_circle,
      ),
      const SizedBox(height: 10),
      _pastilles(evenement.presents, Colors.greenAccent),
      const SizedBox(height: 22),
      _titreListe(
        'Absents',
        evenement.absents.length,
        Colors.redAccent,
        Icons.cancel,
      ),
      const SizedBox(height: 10),
      _pastilles(evenement.absents, Colors.redAccent),
    ];
  }

  // Titre d'une liste avec son compteur
  Widget _titreListe(String titre, int nombre, Color couleur, IconData icone) {
    return Row(
      children: [
        Icon(icone, color: couleur, size: 18),
        const SizedBox(width: 8),
        Text(
          titre,
          style: TextStyle(
            fontFamily: 'Poppins',
            color: couleur,
            fontWeight: FontWeight.bold,
            fontSize: 13,
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: BoxDecoration(
            color: couleur.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            '$nombre',
            style: TextStyle(
              color: couleur,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }

  // Liste de noms sous forme de pastilles (ou message si vide)
  Widget _pastilles(List<String> noms, Color couleur) {
    if (noms.isEmpty) {
      return const Text(
        'Personne pour le moment',
        style: TextStyle(color: Colors.white38, fontSize: 11),
      );
    }

    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: noms.map((nom) => _pastille(nom, couleur)).toList(),
    );
  }

  Widget _pastille(String nom, Color couleur) {
    final initiale = nom.trim().isEmpty ? '?' : nom.trim()[0].toUpperCase();

    return Container(
      padding: const EdgeInsets.fromLTRB(5, 5, 12, 5),
      decoration: BoxDecoration(
        color: couleur.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: couleur.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircleAvatar(
            radius: 11,
            backgroundColor: couleur.withValues(alpha: 0.25),
            child: Text(
              initiale,
              style: TextStyle(
                color: couleur,
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          const SizedBox(width: 7),
          Text(nom, style: const TextStyle(color: Colors.white, fontSize: 11)),
        ],
      ),
    );
  }

  // Une ligne d'info : icône dans un rond + texte
  Widget _ligneInfo(IconData icone, String texte) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: jaune.withValues(alpha: 0.12),
          ),
          child: Icon(icone, color: jaune, size: 19),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            texte,
            style: const TextStyle(
              fontFamily: 'Poppins',
              color: Colors.white,
              fontSize: 13,
            ),
          ),
        ),
      ],
    );
  }

  // Durée calculée à partir des heures ("2h", "1h30", "45 min")
  String _duree() {
    try {
      final d = evenement.heureDebut.split(':');
      final f = evenement.heureFin.split(':');
      final debut = int.parse(d[0]) * 60 + int.parse(d[1]);
      final fin = int.parse(f[0]) * 60 + int.parse(f[1]);
      final diff = fin - debut;
      if (diff <= 0) return '';
      final h = diff ~/ 60;
      final m = diff % 60;
      if (h == 0) return '$m min';
      if (m == 0) return '${h}h';
      return '${h}h${m.toString().padLeft(2, '0')}';
    } catch (_) {
      return '';
    }
  }

  // Même icône que sur la carte de la liste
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

  // INFORMATIONS DATE ET LIEU (pages match)
  Widget _information(IconData icon, String titre, String sousTitre) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: Colors.white, size: 20),
        const SizedBox(width: 5),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                titre,
                style: const TextStyle(color: Colors.white, fontSize: 9),
              ),
              const SizedBox(height: 3),
              Text(
                sousTitre,
                style: const TextStyle(color: Colors.white54, fontSize: 9),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ÉQUIPES
  Widget _equipe(String nom) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.white70, width: 1.5),
        borderRadius: BorderRadius.circular(7),
      ),
      child: Text(
        nom,
        overflow: TextOverflow.ellipsis,
        style: const TextStyle(color: Colors.white, fontSize: 9),
      ),
    );
  }
}
