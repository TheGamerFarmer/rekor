import 'package:flutter/material.dart';
import 'package:frontend_app/mobile_pages/discussion.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../layouts/main_layout.dart';
import '../models/groupe.dart';
import '../models/message.dart';
import '../models/nouveau_groupe.dart';
import '../models/utilisateur.dart';
import '../services/groupe_service.dart';
import '../api/api_client.dart';
import '../widgets/creer_groupe_dialog.dart';
import '../widgets/groupe_tile.dart';

//Page de discussion
class GroupesPage extends StatefulWidget {
  const GroupesPage({super.key, this.service});

  final GroupeService? service;

  @override
  State<GroupesPage> createState() => _GroupesPageState();
}

class _GroupesPageState extends State<GroupesPage> {
  static const _jaune = Color(0xFFFFD60A);

  late final _service = widget.service ?? GroupeService();
  final _moiId = ApiClient.instance.moiId;

  static const _stockage = FlutterSecureStorage();

  // une date de lecture par utilisateur et par groupe
  String _cleLecture(String groupeId) => 'lecture_${_moiId}_$groupeId';

  // Personnes que l'on peut ajouter à un groupe (plus tard : GET /users)
  // Les id doivent correspondre à de vrais utilisateurs en BDD
  List<Utilisateur> _utilisateurs = [];

  // Groupes chargés depuis l'API
  List<Groupe> _groupes = [];
  bool _chargement = true;
  String? _erreur;

  String _recherche = '';

  @override
  void initState() {
    super.initState();
    _charger();
  }

  // Groupes + membres depuis l'API ; messages et lecture restent fictifs
  Future<void> _charger() async {
    setState(() {
      _chargement = true;
      _erreur = null;
    });
    try {
      _utilisateurs = await _service.utilisateurs().timeout(
        const Duration(seconds: 10),
      );
      final recus = await _service.lister().timeout(
        const Duration(seconds: 10),
      );

      final complets = await Future.wait(
        recus.map((g) async {
          final membres = await _service
              .membres(g.id)
              .timeout(const Duration(seconds: 10));
          // pas membre : on ignore (l'API refuserait les messages)
          if (!membres.contains(_moiId)) return null;

          final messages = await _chargerMessages(g.id);
          final lecture = await _stockage.read(key: _cleLecture(g.id));
          return g.copyWith(
            participantIds: membres,
            messages: messages,
            dernierMessage: messages.lastOrNull,
            derniereLecture: DateTime.tryParse(lecture ?? ''),
          );
        }),
      );
      if (!mounted) return;
      setState(() {
        _groupes = complets.nonNulls.toList();
        _chargement = false;
      });
    } catch (e) {
      debugPrint('ERREUR : $e');
      if (!mounted) return;
      setState(() {
        _erreur = e.toString();
        _chargement = false;
      });
    }
  }

  Future<List<Message>> _chargerMessages(String groupeId) => _service
      .messages(
        groupeId,
        moiId: _moiId,
        noms: {for (final u in _utilisateurs) u.id: u.nomComplet},
      )
      .timeout(const Duration(seconds: 10));

  Future<List<Message>> _envoyerMessage(Groupe groupe, String texte) async {
    await _service.envoyerMessage(groupe.id, texte);
    final messages = await _chargerMessages(groupe.id);
    _remplacerGroupe(
      groupe,
      (ancien) => ancien.copyWith(
        messages: messages,
        dernierMessage: messages.lastOrNull,
        derniereLecture: DateTime.now(),
      ),
    );
    return messages;
  }

  Future<List<Message>> _modifierMessage(
    Groupe groupe,
    String messageId,
    String texte,
  ) async {
    await _service.modifierMessage(groupe.id, messageId, texte);
    final messages = await _chargerMessages(groupe.id);
    _remplacerGroupe(
      groupe,
      (ancien) => ancien.copyWith(
        messages: messages,
        dernierMessage: messages.lastOrNull,
      ),
    );
    return messages;
  }

  Future<List<Message>> _supprimerMessage(
    Groupe groupe,
    String messageId,
  ) async {
    await _service.supprimerMessage(groupe.id, messageId);
    final messages = await _chargerMessages(groupe.id);
    _remplacerGroupe(
      groupe,
      (ancien) => ancien.copyWith(
        messages: messages,
        dernierMessage: messages.lastOrNull,
        effacerDernierMessage: messages.isEmpty,
      ),
    );
    return messages;
  }

  void _afficherErreur(Object e) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(e.toString())));
  }

  // Remplace un groupe de la liste par sa version modifiée
  void _remplacerGroupe(
    Groupe groupe,
    Groupe Function(Groupe ancien) modifier,
  ) {
    final index = _groupes.indexWhere((g) => g.id == groupe.id);
    if (index == -1) return;
    setState(() => _groupes[index] = modifier(_groupes[index]));
  }

  // Ajoute des personnes à un groupe (API : POST /group/{id}/members/{userId})
  Future<void> _ajouterParticipants(Groupe groupe, Set<String> ids) async {
    try {
      for (final id in ids) {
        await _service.ajouterMembre(groupe.id, id);
      }
      _remplacerGroupe(
        groupe,
        (ancien) =>
            ancien.copyWith(participantIds: {...ancien.participantIds, ...ids}),
      );
    } catch (e) {
      _afficherErreur(e);
    }
  }

  Future<void> _retirerParticipant(Groupe groupe, String id) async {
    await _service.retirerMembre(groupe.id, id);
    _remplacerGroupe(
      groupe,
      (ancien) => ancien.copyWith(
        participantIds: {...ancien.participantIds}..remove(id),
      ),
    );
  }

  // Enlève la pastille bleue d'un groupe (local pour l'instant)
  // Retient jusqu'à quel message on a lu
  void _marquerCommeLu(Groupe groupe) {
    final date = groupe.dernierMessage?.date ?? DateTime.now();
    _stockage.write(key: _cleLecture(groupe.id), value: date.toIso8601String());
    _remplacerGroupe(
      groupe,
      (ancien) => ancien.copyWith(derniereLecture: date),
    );
  }

  // Quitte le groupe (API : DELETE /group/{id}/members/{userId})
  Future<void> _quitterGroupe(Groupe groupe) async {
    try {
      await _service.retirerMembre(groupe.id, _moiId);
      if (!mounted) return;
      setState(() => _groupes.removeWhere((g) => g.id == groupe.id));
    } catch (e) {
      _afficherErreur(e);
    }
  }

  // ouvre le popup, puis crée le groupe via l'API
  Future<void> _creerGroupe() async {
    final resultat = await showDialog<NouveauGroupe>(
      context: context,
      builder: (context) => CreerGroupeDialog(
        utilisateurs: _utilisateurs.where((u) => u.id != _moiId).toList(),
        groupeExiste: (_) => false,
      ),
    );

    // null = popup fermé sans valider
    if (resultat == null || !mounted) return;

    try {
      // les groupes qu'on avait déjà, pour reconnaître le nouveau
      final anciensIds = _groupes.map((g) => g.id).toSet();

      await _service.creer(
        nom: resultat.nom,
        proprietaireId: _moiId,
        membreIds: {_moiId, ...resultat.participants.map((u) => u.id)},
      );
      await _charger();

      final message = resultat.premierMessage;
      if (message == null) return;

      final nouveau = _groupes
          .where((g) => !anciensIds.contains(g.id) && g.nom == resultat.nom)
          .firstOrNull;
      if (nouveau == null) {
        throw Exception('Groupe créé, mais le message n\'a pas été envoyé');
      }
      await _envoyerMessage(nouveau, message);
    } catch (e) {
      _afficherErreur(e);
    }
  }

  Future<void> _renommerGroupe(Groupe groupe, String nom) async {
    await _service.renommer(groupe.id, nom);
    _remplacerGroupe(groupe, (ancien) => ancien.copyWith(nom: nom));
  }

  // Ouvre la discussion d'un groupe
  void _ouvrirGroupe(Groupe groupe) {
    // On ouvre le groupe : les messages sont considérés comme lus
    _marquerCommeLu(groupe);

    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => DiscussionPage(
          groupe: groupe,
          utilisateurs: _utilisateurs,
          onEnvoyer: (texte) => _envoyerMessage(groupe, texte),
          onModifierMessage: (id, texte) => _modifierMessage(groupe, id, texte),
          onSupprimerMessage: (id) => _supprimerMessage(groupe, id),
          onQuitter: () => _quitterGroupe(groupe),
          onRenommer: (nom) => _renommerGroupe(groupe, nom),
          onParticipantsAjoutes: (ids) => _ajouterParticipants(groupe, ids),
          onParticipantRetire: (id) => _retirerParticipant(groupe, id),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Groupes dont le nom contient le texte recherché, le plus récent en premier
    final liste =
        _groupes
            .where(
              (g) => g.nom.toLowerCase().contains(_recherche.toLowerCase()),
            )
            .toList()
          ..sort((a, b) => b.derniereActivite.compareTo(a.derniereActivite));

    return MainLayout(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 130, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'DISCUSSIONS',
              style: TextStyle(
                color: _jaune,
                fontSize: 32,
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                // Barre de recherche
                Expanded(
                  child: SizedBox(
                    height: 48,
                    child: TextField(
                      style: const TextStyle(color: Colors.white),
                      cursorColor: Colors.white,
                      onChanged: (texte) => setState(() => _recherche = texte),
                      decoration: InputDecoration(
                        hintText: 'Chercher un groupe...',
                        hintStyle: const TextStyle(color: Colors.white70),
                        prefixIcon: const Icon(
                          Icons.search,
                          color: Colors.white70,
                        ),
                        filled: true,
                        fillColor: Colors.white10,
                        contentPadding: const EdgeInsets.symmetric(vertical: 0),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(30),
                          borderSide: const BorderSide(color: Colors.white24),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(30),
                          borderSide: const BorderSide(color: Colors.white54),
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                // Bouton + : ouvre le formulaire de création
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: Colors.white10,
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white24),
                  ),
                  child: IconButton(
                    icon: const Icon(Icons.add, color: Colors.white),
                    onPressed: _creerGroupe,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Chargement / erreur / liste des groupes
            if (_chargement)
              const Center(child: CircularProgressIndicator())
            else if (_erreur != null)
              Column(
                children: [
                  Text(_erreur!, style: const TextStyle(color: Colors.white70)),
                  TextButton(
                    onPressed: _charger,
                    child: const Text('Réessayer'),
                  ),
                ],
              )
            else if (liste.isEmpty)
              const Text(
                'Aucun groupe',
                style: TextStyle(color: Colors.white54),
              )
            else
              // Liste des groupes, avec un trait entre chaque
              for (int i = 0; i < liste.length; i++) ...[
                if (i > 0) const Divider(color: Colors.white12, height: 1),
                GroupeTile(
                  groupe: liste[i],
                  onTap: () => _ouvrirGroupe(liste[i]),
                ),
              ],
            const SizedBox(height: 130),
          ],
        ),
      ),
    );
  }
}
