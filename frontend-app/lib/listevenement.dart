class Evenement {
  final String nom;
  final DateTime dateTime;
  final String date;
  final String heureDebut;
  final String heureFin;
  final String lieu;
  final String ville;
  final String equipe1;
  final String equipe2;
  final String arbitre;
  final List<String> presents;
  final List<String> absents;
  final String type;
  final String description;

  Evenement({
    required this.nom,
    required this.date,
    required this.dateTime,
    required this.heureDebut,
    required this.heureFin,
    required this.lieu,
    required this.ville,
    required this.equipe1,
    required this.equipe2,
    required this.arbitre,
    required this.presents,
    required this.absents,
    this.type = 'Match amical',
    this.description = '',
  });

  bool get estTermine => dateTime.isBefore(DateTime.now());

  // ---------- PRÉSENCE ----------

  bool estPresent(String nom) => presents.contains(nom);

  // Met à jour les listes "présents" / "absents" :
  // la personne est retirée des deux, puis ajoutée dans la bonne
  void definirPresence(String nom, bool present) {
    presents.remove(nom);
    absents.remove(nom);
    (present ? presents : absents).add(nom);
  }

  // Texte affiché dans la liste déroulante de création de covoiturage
  @override
  String toString() => '$nom • $date';
}

// Liste globale des évènements, partagée par toutes les pages
// (accueil, page évènements, création de covoiturage, covoiturages...).
// Remplace ces exemples par tes vrais évènements.
// NB : le premier évènement sert de lien pour les covoiturages de démo.
final DateTime _aujourdhui = DateTime.now();

DateTime _dateRelative(int jours, int heure) => DateTime(
  _aujourdhui.year,
  _aujourdhui.month,
  _aujourdhui.day + jours,
  heure,
);

String _dateAffichee(DateTime dateTime) {
  const mois = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ];
  return '${dateTime.day} ${mois[dateTime.month - 1]}';
}

final List<Evenement> evenements = [
  Evenement(
    nom: 'Match amical',
    type: 'Match amical',
    dateTime: _dateRelative(7, 20), // futur → À venir
    date: _dateAffichee(_dateRelative(7, 20)),
    heureDebut: '18:00',
    heureFin: '20:00',
    lieu: 'Gymnase Jean Moulin',
    ville: 'Grenoble',
    equipe1: 'Les Aigles',
    equipe2: 'Les Tigres',
    arbitre: 'Sophie Durand',
    presents: ['Alice', 'Bob'],
    absents: ['Chloé', 'David'],
  ),
  Evenement(
    nom: 'Cours du Mardi',
    type: 'Entraînement',
    dateTime: _dateRelative(1, 20), // futur → À venir
    date: _dateAffichee(_dateRelative(1, 20)),
    heureDebut: '19:00',
    heureFin: '20:00',
    lieu: 'Gymnase court sur foin',
    ville: 'Gières',
    equipe1: '',
    equipe2: '',
    arbitre: '',
    presents: ['Alice', 'Bob', 'Moi'],
    absents: ['David'],
  ),
  Evenement(
    nom: 'Match amical',
    type: 'Match amical',
    dateTime: _dateRelative(2, 20), // futur → À venir
    date: _dateAffichee(_dateRelative(2, 20)),
    heureDebut: '18:00',
    heureFin: '20:00',
    lieu: 'Gymnase court sur foin',
    ville: 'Gières',
    equipe1: 'Gières VBC',
    equipe2: 'À définir',
    arbitre: 'À définir',
    presents: ['Alice'],
    absents: [],
  ),
  Evenement(
    nom: 'Match amical',
    type: 'Match amical',
    dateTime: _dateRelative(-30, 20), // passé → Terminés
    date: _dateAffichee(_dateRelative(-30, 20)),
    heureDebut: '18:00',
    heureFin: '20:00',
    lieu: 'Gymnase Jean Moulin',
    ville: 'Grenoble',
    equipe1: 'Les Aigles',
    equipe2: 'Les Lions',
    arbitre: 'Paul Martin',
    presents: ['Alice', 'Bob', 'Chloé'],
    absents: ['David'],
  ),
  Evenement(
    nom: 'Réunion',
    type: 'Réunion',
    description: 'Bilan de la saison et préparation du prochain tournoi.',
    dateTime: _dateRelative(-14, 19), // passé → Terminés
    date: _dateAffichee(_dateRelative(-14, 19)),
    heureDebut: '18:00',
    heureFin: '19:00',
    lieu: 'Salle des fêtes',
    ville: 'Grenoble',
    equipe1: '',
    equipe2: '',
    arbitre: '',
    presents: ['Alice', 'Bob', 'Chloé'],
    absents: ['David'],
  ),
];
