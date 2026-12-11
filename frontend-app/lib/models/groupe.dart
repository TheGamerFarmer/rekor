import 'dart:typed_data';

import 'message.dart';

class Groupe {
  const Groupe({
    required this.id,
    required this.nom,
    required this.proprietaireId,
    this.dernierMessage,
    this.messages = const [],
    this.image,
    this.imageLocale,
    this.participantIds = const {},
    this.derniereLecture,
  });

  final String id;
  final String nom;
  final String proprietaireId;
  final Message? dernierMessage;
  final String? image;
  final List<Message>? messages;
  final Uint8List? imageLocale;
  final Set<String> participantIds;
  final DateTime? derniereLecture;

  factory Groupe.fromJson(Map<String, dynamic> json) => Groupe(
    id: json['id'] as String,
    nom: json['name'] as String,
    proprietaireId: json['owner'] as String,
  );

  // Les 4 premiers octets d'un ObjectId = timestamp de création (en secondes)
  DateTime get dateCreation => DateTime.fromMillisecondsSinceEpoch(
    int.parse(id.substring(0, 8), radix: 16) * 1000,
  );

  // Tous les messages du groupe, y compris le dernier s'il n'est pas dans la liste
  List<Message> get tousLesMessages {
    final liste = List<Message>.from(messages ?? const []);
    final dernier = dernierMessage;
    if (dernier != null && !liste.any((m) => m.id == dernier.id)) {
      liste.add(dernier);
    }
    return liste;
  }

  // Date du dernier message (ou de création s'il n'y en a pas encore)
  DateTime get derniereActivite => dernierMessage?.date ?? dateCreation;

  // Le dernier message est-il arrivé après la dernière lecture ?
  bool get nonLu {
    final dernier = dernierMessage;
    if (dernier == null) return false;
    if (dernier.auteur == 'Moi') return false;
    final lecture = derniereLecture;
    return lecture == null || dernier.date.isAfter(lecture);
  }

  Groupe copyWith({
    String? nom,
    Message? dernierMessage,
    bool effacerDernierMessage = false,
    List<Message>? messages,
    Set<String>? participantIds,
    DateTime? derniereLecture,
  }) {
    return Groupe(
      id: id,
      nom: nom ?? this.nom,
      proprietaireId: proprietaireId,
      dernierMessage: effacerDernierMessage
          ? null
          : dernierMessage ?? this.dernierMessage,
      image: image,
      imageLocale: imageLocale,
      participantIds: participantIds ?? this.participantIds,
      messages: messages ?? this.messages,
      derniereLecture: derniereLecture ?? this.derniereLecture,
    );
  }
}
