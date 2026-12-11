import 'package:frontend_app/listevenement.dart';

List<Evenement> creerEvenementsTest() {
  final maintenant = DateTime.now();
  return [
    Evenement(
      id: 'entrainement',
      nom: 'Entraînement',
      date: 'Demain',
      dateTime: maintenant.add(const Duration(days: 1)),
      heureDebut: '18:00',
      heureFin: '20:00',
      lieu: 'Gymnase',
      ville: 'Gières',
      equipe1: 'Les Aigles',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: 'Entraînement',
    ),
    Evenement(
      id: 'reunion',
      nom: 'Réunion',
      date: 'Hier',
      dateTime: maintenant.subtract(const Duration(days: 1)),
      heureDebut: '18:00',
      heureFin: '20:00',
      lieu: 'Salle',
      ville: 'Gières',
      equipe1: '',
      equipe2: '',
      arbitre: '',
      presents: [],
      absents: [],
      type: 'Réunion',
      description: 'Bilan de la saison et préparation du prochain tournoi.',
    ),
    Evenement(
      id: 'match',
      nom: 'Match amical',
      date: 'Dans deux jours',
      dateTime: maintenant.add(const Duration(days: 2)),
      heureDebut: '14:00',
      heureFin: '16:00',
      lieu: 'Gymnase',
      ville: 'Gières',
      equipe1: 'Les Aigles',
      equipe2: 'Les Lynx',
      arbitre: '',
      presents: [],
      absents: [],
      type: 'Match amical',
    ),
  ];
}

void initialiserEvenementsTest() {
  evenements = creerEvenementsTest();
}
