import 'package:rekor_api/api.dart' as generated;

import 'convoiturage.dart';
import 'services/evenement_api.dart';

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

  bool estPresent(String nom) => presents.contains(nom);

  void definirPresence(String nom, bool present) {
    presents.remove(nom);
    absents.remove(nom);
    (present ? presents : absents).add(nom);
  }

  @override
  String toString() => '$nom • $date';

  factory Evenement.fromApi(generated.EventListItem event) {
    final dateTime = event.date.toLocal();
    final heureConnue = _heureConnue(event.date);
    return Evenement(
      id: event.id,
      group: event.group,
      nom: event.name,
      dateTime: dateTime,
      date: _dateFormatee(dateTime),
      heureDebut: heureConnue ? _heureFormatee(dateTime) : '',
      heureFin: heureConnue
          ? _heureFormatee(
              dateTime.add(Duration(minutes: event.duration.toInt())),
            )
          : '',
      duration: event.duration,
      lieu: event.place,
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: _typeDepuisApi(event.type),
      description: event.description,
    );
  }

  factory Evenement.fromJson(Map<String, dynamic> json) {
    final dateOriginale = DateTime.parse(json['date'].toString());
    final dateTime = dateOriginale.toLocal();
    final duration = num.tryParse('${json['duration']}') ?? 0;
    final heureConnue = _heureConnue(dateOriginale);

    return Evenement(
      id: json['id'].toString(),
      group: json['group']?.toString() ?? '',
      nom: json['name']?.toString() ?? '',
      dateTime: dateTime,
      date: _dateFormatee(dateTime),
      heureDebut: heureConnue ? _heureFormatee(dateTime) : '',
      heureFin: heureConnue
          ? _heureFormatee(dateTime.add(Duration(minutes: duration.toInt())))
          : '',
      duration: duration,
      lieu: json['place']?.toString() ?? '',
      ville: '',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: _typeDepuisJson(json['type']?.toString() ?? ''),
      description: json['description']?.toString() ?? '',
    );
  }

  static bool _heureConnue(DateTime date) {
    final utc = date.toUtc();
    return utc.hour != 0 || utc.minute != 0 || utc.second != 0;
  }

  static String _heureFormatee(DateTime date) =>
      '${date.hour.toString().padLeft(2, '0')}:'
      '${date.minute.toString().padLeft(2, '0')}';

  static String _dateFormatee(DateTime date) =>
      '${date.day} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][date.month - 1]}';

  static String _typeDepuisApi(generated.EventListItemTypeEnum type) {
    switch (type) {
      case generated.EventListItemTypeEnum.entrainement:
        return 'Entraînement';
      case generated.EventListItemTypeEnum.matchAmical:
        return 'Match amical';
      case generated.EventListItemTypeEnum.matchComptitif:
        return 'Match compétition';
      case generated.EventListItemTypeEnum.runion:
        return 'Réunion';
      case generated.EventListItemTypeEnum.autre:
        return 'Autres';
    }
  }

  static String _typeDepuisJson(String type) {
    switch (type) {
      case 'Entrainement':
        return 'Entraînement';
      case 'Match-amical':
        return 'Match amical';
      case 'Match-compétitif':
        return 'Match compétition';
      case 'Réunion':
        return 'Réunion';
      case 'Autre':
        return 'Autres';
      default:
        return type;
    }
  }
}

List<Evenement> evenements = [];

Future<void> chargerEvenements() async {
  evenements = await EvenementApi.lister();
  await Future.wait(
    evenements.map((evenement) async {
      final present = await EvenementApi.maPresence(evenement.id);
      if (present != null) {
        evenement.definirPresence(utilisateurActuel, present);
      }
    }),
  );
}
