import 'package:rekor_api/api.dart' as generated;
import 'package:intl/intl.dart';

import 'package:frontend_app/services/evenement_api.dart';
import 'package:rekor_api/api.dart' as generated;
import 'package:intl/intl.dart';

import 'convoiturage.dart';

class Evenement {
  final String id;
  final String group;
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
  final num duration;

  Evenement({
    this.id = '',
    this.group = '',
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
    this.duration = 0,
  });

  bool get estTermine => dateTime.isBefore(DateTime.now());

  // ---------- PRÉSENCE ----------

  bool estPresent(String nom) => presents.contains(nom);

  void definirPresence(String nom, bool present) {
    presents.remove(nom);
    absents.remove(nom);
    (present ? presents : absents).add(nom);
  }

  // ---------- AFFICHAGE ----------

  @override
  String toString() => '$nom • $date';

  // ---------- CONVERSION DEPUIS L'API REKOR ----------

  factory Evenement.fromApi(generated.EventListItem event) {
    final dateTime = event.date.toLocal();

    // Le back ne stocke que la date : minuit UTC = heure inconnue
    final utc = event.date.toUtc();
    final heureConnue = utc.hour != 0 || utc.minute != 0 || utc.second != 0;

    String type;

    switch (event.type) {
      case generated.EventListItemTypeEnum.entrainement:
        type = 'Entraînement';
        break;

      case generated.EventListItemTypeEnum.runion:
        type = 'Réunion';
        break;

      case generated.EventListItemTypeEnum.autre:
        type = 'Autres';
        break;

  // ---------- CONVERSION DEPUIS L'API REKOR ----------

  factory Evenement.fromApi(generated.EventListItem event) {
    final dateTime = event.date.toLocal();

    // Le back ne stocke que la date : minuit UTC = heure inconnue
    final utc = event.date.toUtc();
    final heureConnue = utc.hour != 0 || utc.minute != 0 || utc.second != 0;

    String type;
      default:
        type = event.type.toJson();
    }

    return Evenement(
      id: event.id,
      group: event.group,
      nom: event.name,
      dateTime: dateTime,
      date:
          '${dateTime.day} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][dateTime.month - 1]}',
      heureDebut: heureConnue
          ? '${dateTime.hour.toString().padLeft(2, '0')}:'
                '${dateTime.minute.toString().padLeft(2, '0')}'
          : '',
      heureFin: heureConnue
          ? DateFormat('HH:mm')
                .format(dateTime.add(Duration(minutes: event.duration.toInt())))
          : '',
      duration: event.duration,
      lieu: event.place,
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: type,
      description: event.description,
    );
  }

  // ---------- CONVERSION DEPUIS JSON ----------

  factory Evenement.fromJson(Map<String, dynamic> json) {
    final dateTime = DateTime.parse(json['date'].toString()).toLocal();
    switch (event.type) {
      case generated.EventListItemTypeEnum.entrainement:
        type = 'Entraînement';
        break;

      case generated.EventListItemTypeEnum.runion:
        type = 'Réunion';
        break;

      case generated.EventListItemTypeEnum.autre:
        type = 'Autres';
        break;

      default:
        type = event.type.toJson();
    }
    return Evenement(
      id: json['id'].toString(),
      nom: json['name'] ?? '',
      dateTime: dateTime,
      date:
          '${dateTime.day.toString().padLeft(2, '0')}/'
          '${dateTime.month.toString().padLeft(2, '0')}/'
          '${dateTime.year}',
      heureDebut:
          '${dateTime.hour.toString().padLeft(2, '0')}:'
          '${dateTime.minute.toString().padLeft(2, '0')}',
      heureFin: DateFormat('HH:mm').format(
        dateTime.add(
          Duration(minutes: (num.tryParse('${json['duration']}') ?? 0).toInt()),
        ),
      ),
      duration: num.tryParse('${json['duration']}') ?? 0,
      lieu: json['place'] ?? '',
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: json['type'] ?? '',
      description: json['description'] ?? '',
    );
  }
}

// ---------- LISTE GLOBALE DES ÉVÉNEMENTS ----------

// Liste partagée par les pages de l'application.
// On conserve les exemples pour le moment afin de ne pas
// perturber les pages d'accueil et de covoiturage.

    return Evenement(
      id: event.id,
      group: event.group,
      nom: event.name,
      dateTime: dateTime,
      date:
          '${dateTime.day} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][dateTime.month - 1]}',
      heureDebut: heureConnue
          ? '${dateTime.hour.toString().padLeft(2, '0')}:'
                '${dateTime.minute.toString().padLeft(2, '0')}'
          : '',
      heureFin: heureConnue
          ? DateFormat('HH:mm')
                .format(dateTime.add(Duration(minutes: event.duration.toInt())))
          : '',
      duration: event.duration,
      lieu: event.place,
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: type,
      description: event.description,
    );
  }

  // ---------- CONVERSION DEPUIS JSON ----------

  factory Evenement.fromJson(Map<String, dynamic> json) {
    final dateTime = DateTime.parse(json['date'].toString()).toLocal();

    return Evenement(
      id: json['id'].toString(),
      nom: json['name'] ?? '',
      dateTime: dateTime,
      date:
          '${dateTime.day.toString().padLeft(2, '0')}/'
          '${dateTime.month.toString().padLeft(2, '0')}/'
          '${dateTime.year}',
      heureDebut:
          '${dateTime.hour.toString().padLeft(2, '0')}:'
          '${dateTime.minute.toString().padLeft(2, '0')}',
      heureFin: DateFormat('HH:mm').format(
        dateTime.add(
          Duration(minutes: (num.tryParse('${json['duration']}') ?? 0).toInt()),
        ),
      ),
      duration: num.tryParse('${json['duration']}') ?? 0,
      lieu: json['place'] ?? '',
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: json['type'] ?? '',
      description: json['description'] ?? '',
    );
  }
}

// ---------- LISTE GLOBALE DES ÉVÉNEMENTS ----------

// Liste partagée par les pages de l'application.
// On conserve les exemples pour le moment afin de ne pas
// perturber les pages d'accueil et de covoiturage.
List<Evenement> evenements = []; // plus de "final"

Future<void> chargerEvenements() async {
  evenements = await EvenementApi.lister();
  // Présence initiale de l'utilisateur connecté
  await Future.wait(
    evenements.map((e) async {
      final present = await EvenementApi.maPresence(e.id);
      if (present != null) e.definirPresence(utilisateurActuel, present);
    }),
  );
}
final List<Evenement> evenements = [
  Evenement(
    nom: 'Match amical',
    type: 'Match amical',
    dateTime: DateTime(2026, 12, 15, 20, 0),
    date: '15 déc.',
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
    dateTime: DateTime(2026, 12, 2, 20, 0),
    date: '2 déc.',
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
    dateTime: DateTime(2026, 12, 6, 20, 0),
    date: '6 déc.',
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
    dateTime: DateTime(2026, 10, 20, 20, 0),
    date: '20 oct.',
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
    dateTime: DateTime(2026, 11, 5, 19, 0),
    date: '5 nov.',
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
