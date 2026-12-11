import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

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
  static const _gris = Color(0xFF2C2C2E);
  static const _barre = Color(0xFF111111);

  static const _jours = [
    'lundi',
    'mardi',
    'mercredi',
    'jeudi',
    'vendredi',
    'samedi',
    'dimanche',
  ];
  static const _moisNoms = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ];

  // Couleurs des noms d'auteurs (une couleur fixe par personne)
  static const _palette = [
    Color(0xFF7FA6FF),
    Color(0xFF6EE7B7),
    Color(0xFFFFA8A8),
    Color(0xFFC4A8FF),
    Color(0xFFFFC27A),
    Color(0xFF7DE3F4),
  ];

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

  bool _envoiEnCours = false;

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

  // ---------- Dates ----------

  String _deux(int n) => n.toString().padLeft(2, '0');

  String _heure(DateTime d) {
    final l = d.toLocal();
    return '${_deux(l.hour)}:${_deux(l.minute)}';
  }

  bool _memeJour(DateTime a, DateTime b) {
    final x = a.toLocal();
    final y = b.toLocal();
    return x.year == y.year && x.month == y.month && x.day == y.day;
  }

  String _libelleJour(DateTime d) {
    final l = d.toLocal();
    final now = DateTime.now();
    final jour = DateTime(l.year, l.month, l.day);
    final auj = DateTime(now.year, now.month, now.day);
    final diff = auj.difference(jour).inDays;

    if (diff == 0) return "Aujourd'hui";
    if (diff == 1) return 'Hier';
    final base = '${_jours[l.weekday - 1]} ${l.day} ${_moisNoms[l.month - 1]}';
    return l.year == now.year ? base : '$base ${l.year}';
  }

  // ---------- Actions ----------

  // Ajoute le message tapé à la liste
  Future<void> _envoyer() async {
    final texte = _saisieCtrl.text.trim();
    if (texte.isEmpty || _envoiEnCours) return;
    setState(() => _envoiEnCours = true);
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
      if (mounted) setState(() => _envoiEnCours = false);
    }
  }

  // Appui long sur un message : copier (tous) / modifier, supprimer (les miens)
  Future<void> _actionsMessage(Message message) async {
    final estMoi = message.auteur == 'Moi';

    final action = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: const Color(0xFF1C1C1E),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetContext) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 12, 8, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 8),
                decoration: BoxDecoration(
                  color: Colors.white24,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.copy_rounded, color: Colors.white70),
                title: const Text(
                  'Copier',
                  style: TextStyle(color: Colors.white),
                ),
                onTap: () => Navigator.pop(sheetContext, 'copier'),
              ),
              if (estMoi) ...[
                ListTile(
                  leading: const Icon(
                    Icons.edit_rounded,
                    color: Colors.white70,
                  ),
                  title: const Text(
                    'Modifier',
                    style: TextStyle(color: Colors.white),
                  ),
                  onTap: () => Navigator.pop(sheetContext, 'modifier'),
                ),
                ListTile(
                  leading: const Icon(
                    Icons.delete_outline_rounded,
                    color: Colors.redAccent,
                  ),
                  title: const Text(
                    'Supprimer',
                    style: TextStyle(color: Colors.redAccent),
                  ),
                  onTap: () => Navigator.pop(sheetContext, 'supprimer'),
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (!mounted) return;
    switch (action) {
      case 'copier':
        await Clipboard.setData(ClipboardData(text: message.corps));
        if (!mounted) return;
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Message copié')));
      case 'modifier':
        await _modifierMessage(message);
      case 'supprimer':
        await _supprimerMessage(message);
    }
  }

  Future<void> _modifierMessage(Message message) async {
    var texteModifie = message.corps;
    final texte = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: _gris,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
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
          cursorColor: _jaune,
          onChanged: (valeur) => texteModifie = valeur,
          decoration: const InputDecoration(
            hintText: 'Votre message',
            hintStyle: TextStyle(color: Colors.white54),
            focusedBorder: UnderlineInputBorder(
              borderSide: BorderSide(color: _jaune),
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text(
              'Annuler',
              style: TextStyle(color: Colors.white70),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, texteModifie.trim()),
            child: const Text(
              'Enregistrer',
              style: TextStyle(color: _jaune, fontWeight: FontWeight.bold),
            ),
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
        backgroundColor: _gris,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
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
            child: const Text(
              'Annuler',
              style: TextStyle(color: Colors.white70),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text(
              'Supprimer',
              style: TextStyle(
                color: Colors.redAccent,
                fontWeight: FontWeight.bold,
              ),
            ),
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
            if (mounted) setState(() {});
          },
          onRetirer: (id) async {
            await widget.onParticipantRetire(id);
            _participantIds.remove(id);
            if (mounted) setState(() {});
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

  Color _couleurAuteur(String nom) =>
      _palette[nom.hashCode.abs() % _palette.length];

  // ---------- Interface ----------

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: Column(
          children: [
            _enTete(),
            // Les messages prennent toute la place restante et défilent
            Expanded(child: _listeMessages()),
            _barreSaisie(),
          ],
        ),
      ),
    );
  }

  // Barre du haut : retour, photo, nom + nombre de participants
  // (un clic ouvre les informations du groupe)
  Widget _enTete() {
    final sansPhoto = _groupe.image == null && _groupe.imageLocale == null;
    final n = _participantIds.length;

    return Container(
      padding: const EdgeInsets.fromLTRB(4, 6, 8, 8),
      decoration: const BoxDecoration(
        color: _barre,
        border: Border(bottom: BorderSide(color: Colors.white10)),
      ),
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
            onPressed: () => Navigator.pop(context),
          ),
          Expanded(
            child: InkWell(
              onTap: _ouvrirDetails,
              borderRadius: BorderRadius.circular(16),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(2),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: _jaune, width: 2),
                      ),
                      child: CircleAvatar(
                        radius: 22,
                        backgroundColor: Colors.white24,
                        backgroundImage: _imageGroupe(),
                        // Icône affichée uniquement s'il n'y a pas de photo
                        child: sansPhoto
                            ? const Icon(Icons.group, color: Colors.white)
                            : null,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _groupe.nom,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          if (n > 0)
                            Text(
                              n > 1 ? '$n participants' : '1 participant',
                              style: const TextStyle(
                                color: Colors.white54,
                                fontSize: 12,
                              ),
                            ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.info_outline_rounded,
                      color: Colors.white54,
                    ),
                    const SizedBox(width: 4),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Liste défilante : une bulle par message, avec séparateurs de jours
  Widget _listeMessages() {
    if (_messages.isEmpty) return _etatVide();

    return ListView.builder(
      controller: _scrollCtrl,
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      itemCount: _messages.length,
      itemBuilder: (context, i) {
        final m = _messages[i];
        final precedent = i > 0 ? _messages[i - 1] : null;
        final nouveauJour =
            precedent == null || !_memeJour(precedent.date, m.date);
        final premierDuGroupe = nouveauJour || precedent.auteur != m.auteur;

        return Column(
          children: [
            if (nouveauJour) _separateurJour(m.date),
            _bulle(m, premierDuGroupe: premierDuGroupe),
          ],
        );
      },
    );
  }

  Widget _etatVide() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.chat_bubble_outline_rounded,
            size: 48,
            color: Colors.white24,
          ),
          const SizedBox(height: 12),
          const Text(
            'Aucun message pour le moment',
            style: TextStyle(color: Colors.white54),
          ),
          const SizedBox(height: 4),
          Text(
            'Écris le premier !',
            style: TextStyle(color: _jaune.withValues(alpha: 0.8)),
          ),
        ],
      ),
    );
  }

  Widget _separateurJour(DateTime d) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          decoration: BoxDecoration(
            color: Colors.white10,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(
            _libelleJour(d),
            style: const TextStyle(
              color: Colors.white60,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }

  // Mes messages à droite en jaune, ceux des autres à gauche en gris
  Widget _bulle(Message message, {required bool premierDuGroupe}) {
    final moi = message.auteur == 'Moi';
    const grand = Radius.circular(18);
    const petit = Radius.circular(4);

    return Padding(
      padding: EdgeInsets.only(top: premierDuGroupe ? 6 : 0, bottom: 3),
      child: Align(
        alignment: moi ? Alignment.centerRight : Alignment.centerLeft,
        child: GestureDetector(
          onLongPress: () {
            HapticFeedback.selectionClick();
            _actionsMessage(message);
          },
          child: Container(
            // La bulle ne dépasse pas 78 % de la largeur de l'écran
            constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.78,
            ),
            padding: const EdgeInsets.fromLTRB(14, 8, 12, 6),
            decoration: BoxDecoration(
              color: moi ? _jaune : _gris,
              borderRadius: BorderRadius.only(
                topLeft: grand,
                topRight: grand,
                bottomLeft: moi ? grand : petit,
                bottomRight: moi ? petit : grand,
              ),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (!moi && premierDuGroupe) ...[
                  Text(
                    message.auteur,
                    style: TextStyle(
                      color: _couleurAuteur(message.auteur),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 2),
                ],
                Text(
                  message.corps,
                  style: TextStyle(
                    color: moi ? Colors.black : Colors.white,
                    fontSize: 15,
                    height: 1.3,
                  ),
                ),
                const SizedBox(height: 3),
                Align(
                  alignment: Alignment.centerRight,
                  child: Text(
                    _heure(message.date),
                    style: TextStyle(
                      color: moi ? Colors.black54 : Colors.white38,
                      fontSize: 10,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // Champ de texte + bouton d'envoi, collés en bas de la page
  Widget _barreSaisie() {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
      decoration: const BoxDecoration(
        color: _barre,
        border: Border(top: BorderSide(color: Colors.white10)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: TextField(
              controller: _saisieCtrl,
              style: const TextStyle(color: Colors.white),
              cursorColor: _jaune,
              minLines: 1,
              maxLines: 4,
              textCapitalization: TextCapitalization.sentences,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _envoyer(),
              decoration: InputDecoration(
                hintText: 'Écrire un message...',
                hintStyle: const TextStyle(color: Colors.white54),
                filled: true,
                fillColor: _gris,
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 12,
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(26),
                  borderSide: BorderSide.none,
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(26),
                  borderSide: BorderSide(color: _jaune.withValues(alpha: 0.7)),
                ),
              ),
            ),
          ),
          const SizedBox(width: 10),
          // Bouton d'envoi : jaune quand il y a du texte, grisé sinon
          ValueListenableBuilder<TextEditingValue>(
            valueListenable: _saisieCtrl,
            builder: (context, valeur, child) {
              final actif = valeur.text.trim().isNotEmpty && !_envoiEnCours;
              return AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: actif ? _jaune : Colors.white12,
                  shape: BoxShape.circle,
                ),
                child: _envoiEnCours
                    ? const Padding(
                        padding: EdgeInsets.all(14),
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white70,
                        ),
                      )
                    : IconButton(
                        icon: Icon(
                          Icons.send_rounded,
                          color: actif ? Colors.black : Colors.white38,
                          size: 20,
                        ),
                        onPressed: actif ? _envoyer : null,
                      ),
              );
            },
          ),
        ],
      ),
    );
  }
}
