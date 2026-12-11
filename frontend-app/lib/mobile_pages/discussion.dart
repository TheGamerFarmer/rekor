import 'package:flutter/material.dart';

import '../models/groupe.dart';
import '../models/message.dart';
import '../models/utilisateur.dart';
import 'groupe_detail_page.dart';

// Page d'un groupe : photo, nom, liste des messages et barre de saisie
class DiscussionPage extends StatefulWidget {
  const DiscussionPage({
    super.key,
    required this.groupe,
    required this.utilisateurs,
    required this.onEnvoyer,
    required this.onModifierMessage,
    required this.onSupprimerMessage,
    required this.onQuitter,
    required this.onParticipantsAjoutes,
    required this.onParticipantRetire,
    required this.onRenommer,
  });

  // Le groupe sur lequel on a cliqué dans la liste
  final Groupe groupe;

  final Future<void> Function(String nom) onRenommer;
  // Toutes les personnes connues (pour retrouver les participants du groupe)
  final List<Utilisateur> utilisateurs;

  // Appelée à chaque message envoyé, pour que la page des groupes le garde
  final Future<List<Message>> Function(String texte) onEnvoyer;
  final Future<List<Message>> Function(String id, String texte)
  onModifierMessage;
  final Future<List<Message>> Function(String id) onSupprimerMessage;
  // Appelée quand l'utilisateur quitte le groupe
  final VoidCallback onQuitter;

  // Appelée quand on ajoute des personnes au groupe
  final void Function(Set<String> ids) onParticipantsAjoutes;
  final Future<void> Function(String id) onParticipantRetire;

  @override
  State<DiscussionPage> createState() => _DiscussionPageState();
}

class _DiscussionPageState extends State<DiscussionPage> {
  static const _jaune = Color(0xFFFFD60A);

  // Raccourci : dans le State, le groupe reçu s'écrit "widget.groupe".
  late Groupe _groupe = widget.groupe;
  // Copie modifiable des messages (on y ajoute ceux qu'on envoie)
  late final List<Message> _messages = List<Message>.from(
    _groupe.tousLesMessages,
  );

  // ids des participants (mis à jour quand on en ajoute)
  late final Set<String> _participantIds = {..._groupe.participantIds};

  // Texte tapé dans la barre de saisie
  final _saisieCtrl = TextEditingController();

  // Permet de faire défiler la liste jusqu'en bas
  final _scrollCtrl = ScrollController();

  @override
  void initState() {
    super.initState();
    // À l'ouverture, on affiche directement les messages les plus récents
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _allerEnBas(animer: false),
    );
  }

  @override
  void dispose() {
    _saisieCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  // Fait défiler la liste jusqu'au dernier message
  void _allerEnBas({bool animer = true}) {
    if (!_scrollCtrl.hasClients) return;
    final bas = _scrollCtrl.position.maxScrollExtent;
    if (animer) {
      _scrollCtrl.animateTo(
        bas,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
      );
    } else {
      _scrollCtrl.jumpTo(bas);
    }
  }

  // Ajoute le message tapé à la liste
  bool _envoiEnCours = false;

  Future<void> _envoyer() async {
    final texte = _saisieCtrl.text.trim();
    if (texte.isEmpty || _envoiEnCours) return;
    _envoiEnCours = true;
    try {
      final messages = await widget.onEnvoyer(texte);
      if (!mounted) return;
      setState(() {
        _messages
          ..clear()
          ..addAll(messages);
      });
      _saisieCtrl.clear();
      WidgetsBinding.instance.addPostFrameCallback((_) => _allerEnBas());
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      _envoiEnCours = false;
    }
  }

  Future<void> _modifierMessage(Message message) async {
    var texteModifie = message.corps;
    final texte = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: const Color(0xFF2C2C2E),
        title: const Text(
          'Modifier le message',
          style: TextStyle(color: Colors.white),
        ),
        content: TextFormField(
          initialValue: message.corps,
          autofocus: true,
          minLines: 1,
          maxLines: 5,
          style: const TextStyle(color: Colors.white),
          onChanged: (valeur) => texteModifie = valeur,
          decoration: const InputDecoration(
            hintText: 'Votre message',
            hintStyle: TextStyle(color: Colors.white54),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, texteModifie.trim()),
            child: const Text('Enregistrer'),
          ),
        ],
      ),
    );
    if (texte == null || texte.isEmpty || texte == message.corps) return;

    try {
      final messages = await widget.onModifierMessage(message.id, texte);
      if (!mounted) return;
      setState(() {
        _messages
          ..clear()
          ..addAll(messages);
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  Future<void> _supprimerMessage(Message message) async {
    final confirmer = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: const Color(0xFF2C2C2E),
        title: const Text(
          'Supprimer ce message ?',
          style: TextStyle(color: Colors.white),
        ),
        content: const Text(
          'Cette action est irréversible.',
          style: TextStyle(color: Colors.white70),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
    if (confirmer != true) return;

    try {
      final messages = await widget.onSupprimerMessage(message.id);
      if (!mounted) return;
      setState(() {
        _messages
          ..clear()
          ..addAll(messages);
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  // Ouvre la page d'informations du groupe
  Future<void> _ouvrirDetails() async {
    final aQuitte = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (context) => GroupeDetailsPage(
          groupe: _groupe,
          utilisateurs: widget.utilisateurs,
          participantIds: _participantIds,
          onAjouter: (ids) {
            // On retient les nouveaux participants ici aussi
            _participantIds.addAll(ids);
            widget.onParticipantsAjoutes(ids);
          },
          onRetirer: (id) async {
            await widget.onParticipantRetire(id);
            _participantIds.remove(id);
          },
          onRenommer: (nom) async {
            await widget.onRenommer(nom);
            if (mounted) setState(() => _groupe = _groupe.copyWith(nom: nom));
          },
        ),
      ),
    );

    // true = l'utilisateur a quitté le groupe : on prévient la liste, puis on revient
    if (aQuitte == true && mounted) {
      widget.onQuitter();
      Navigator.pop(context);
    }
  }

  // Choisit d'où vient la photo : mémoire, internet ou fichier du projet
  ImageProvider? _imageGroupe() {
    if (_groupe.imageLocale != null) return MemoryImage(_groupe.imageLocale!);
    final image = _groupe.image;
    if (image == null) return null;
    if (image.startsWith('http')) return NetworkImage(image);
    return AssetImage(image);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: Column(
          children: [
            _flecheRetour(),
            _enTete(),
            // Les messages prennent toute la place restante et défilent
            Expanded(child: _listeMessages()),
            _barreSaisie(),
          ],
        ),
      ),
    );
  }

  // Flèche pour revenir à la liste des groupes
  Widget _flecheRetour() {
    return Align(
      alignment: Alignment.centerLeft,
      child: IconButton(
        icon: const Icon(Icons.arrow_back, color: Colors.white),
        onPressed: () => Navigator.pop(context),
      ),
    );
  }

  // Photo ronde + nom du groupe (un clic ouvre les informations)
  Widget _enTete() {
    final sansPhoto = _groupe.image == null && _groupe.imageLocale == null;

    return InkWell(
      onTap: _ouvrirDetails,
      borderRadius: BorderRadius.circular(16),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 4),
        child: Column(
          children: [
            CircleAvatar(
              radius: 32,
              backgroundColor: Colors.white24,
              backgroundImage: _imageGroupe(),
              // Icône affichée uniquement s'il n'y a pas de photo
              child: sansPhoto
                  ? const Icon(Icons.group, color: Colors.white)
                  : null,
            ),
            const SizedBox(height: 12),
            Text(
              _groupe.nom,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Liste défilante : une bulle par message
  Widget _listeMessages() {
    return ListView.builder(
      controller: _scrollCtrl,
      padding: const EdgeInsets.all(16),
      itemCount: _messages.length,
      itemBuilder: (context, i) => _bulle(_messages[i]),
    );
  }

  // Un message dans une bulle grise : l'auteur en petit, puis le texte
  Widget _bulle(Message message) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Align(
        alignment: message.auteur == 'Moi'
            ? Alignment.centerRight
            : Alignment.centerLeft,
        child: Container(
          // La bulle ne dépasse pas 75 % de la largeur de l'écran
          constraints: BoxConstraints(
            maxWidth: MediaQuery.of(context).size.width * 0.75,
          ),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: const Color(0xFF2C2C2E),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 4,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    message.auteur,
                    style: const TextStyle(
                      color: Colors.white70,
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  if (message.auteur == 'Moi')
                    IconButton(
                      tooltip: 'Modifier le message',
                      onPressed: () => _modifierMessage(message),
                      icon: const Icon(Icons.edit, size: 16),
                      color: Colors.white70,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(
                        minWidth: 28,
                        minHeight: 28,
                      ),
                    ),
                  if (message.auteur == 'Moi')
                    IconButton(
                      tooltip: 'Supprimer le message',
                      onPressed: () => _supprimerMessage(message),
                      icon: const Icon(Icons.delete_outline, size: 16),
                      color: Colors.white70,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(
                        minWidth: 28,
                        minHeight: 28,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 2),
              Text(message.corps, style: const TextStyle(color: Colors.white)),
            ],
          ),
        ),
      ),
    );
  }

  // Champ de texte + bouton d'envoi, collés en bas de la page
  Widget _barreSaisie() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _saisieCtrl,
              style: const TextStyle(color: Colors.white),
              cursorColor: Colors.white,
              minLines: 1,
              maxLines: 4,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _envoyer(),
              decoration: InputDecoration(
                hintText: 'Écrire un message...',
                hintStyle: const TextStyle(color: Colors.white54),
                filled: true,
                fillColor: Colors.white10,
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 12,
                ),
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
          const SizedBox(width: 12),
          // Bouton d'envoi
          Container(
            width: 48,
            height: 48,
            decoration: const BoxDecoration(
              color: _jaune,
              shape: BoxShape.circle,
            ),
            child: IconButton(
              icon: const Icon(Icons.send, color: Colors.black, size: 20),
              onPressed: _envoyer,
            ),
          ),
        ],
      ),
    );
  }
}
