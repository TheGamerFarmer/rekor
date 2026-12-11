import 'package:flutter/material.dart';

import '../layouts/main_layout.dart';
import '../../listevenement.dart';
import '../../evenement_liste_card.dart';
import 'evenement_detail_page.dart';
import '../../api/api_client.dart';
import '../../services/evenement_api.dart';

import 'package:rekor_api/api.dart' as generated;

class Evenementpage extends StatefulWidget {
  const Evenementpage({super.key});

  @override
  State<Evenementpage> createState() => _EvenementpageState();
}

class _EvenementpageState extends State<Evenementpage> {
  final Color jaune = const Color(0xFFFFDA1A);

  static const _mois = [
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

  // Types d'évènements du carrousel
  static const _types = [
    'Entraînement',
    'Match amical',
    'Match compétition',
    'Réunion',
    'Autres',
  ];

  static const _optionsTri = ['Type', 'Date croissante', 'Date décroissante'];

  String _tri = 'Date croissante';
  bool _afficherTermines = false;

  // Liste propre à cette page : les autres pages gardent leurs données.
  final List<Evenement> _evenements = [];

  bool _chargement = true;
  String? _erreur;

  // Filtre "Mes événements" : ceux où je suis présent
  bool _mesEvenements = false;
  bool _chargementMes = false;
  Set<String> _mesIds = {};

  // ---------- CHARGEMENT DEPUIS REKOR ----------

  @override
  void initState() {
    super.initState();
    _chargerEvenements();
  }

  Future<void> _chargerEvenements() async {
    try {
      final apiEvents = await ApiClient.instance.getEvents();

      final evenementsApi = apiEvents
          .map((event) => Evenement.fromApi(event))
          .toList();

      if (!mounted) return;

      setState(() {
        _evenements
          ..clear()
          ..addAll(evenementsApi);

        _chargement = false;
        _erreur = null;
      });

      // Si le filtre est actif, on le recalcule (création, suppression...)
      if (_mesEvenements) await _chargerMesIds();
    } catch (e) {
      if (!mounted) return;

      setState(() {
        _chargement = false;
        _erreur = e.toString();
      });
    }
  }

  // ---------- FILTRE "MES ÉVÉNEMENTS" ----------

  Future<void> _basculerMesEvenements() async {
    if (_mesEvenements) {
      setState(() => _mesEvenements = false);
      return;
    }
    setState(() {
      _mesEvenements = true;
      _chargementMes = true;
    });
    await _chargerMesIds();
  }

  // Une requête par événement : on garde ceux où "participe" vaut true pour moi
  Future<void> _chargerMesIds() async {
    final ids = <String>{};

    await Future.wait(
      _evenements.map((e) async {
        try {
          if (await EvenementApi.maPresence(e.id) == true) ids.add(e.id);
        } catch (_) {}
      }),
    );

    if (!mounted) return;

    setState(() {
      _mesIds = ids;
      _chargementMes = false;
    });
  }

  // ---------- TRI ----------

  List<Evenement> _trier(List<Evenement> liste) {
    switch (_tri) {
      case 'Date décroissante':
        liste.sort((a, b) => b.dateTime.compareTo(a.dateTime));
        break;
      case 'Type':
        liste.sort((a, b) {
          final c = a.type.compareTo(b.type);
          return c != 0 ? c : a.dateTime.compareTo(b.dateTime);
        });
        break;
      default:
        liste.sort((a, b) => a.dateTime.compareTo(b.dateTime));
    }
    return liste;
  }

  // ---------- PAGE ----------

  @override
  Widget build(BuildContext context) {
    final liste = _trier(
      _evenements
          .where((e) => e.estTermine == _afficherTermines)
          .where((e) => !_mesEvenements || _mesIds.contains(e.id))
          .toList(),
    );

    return MainLayout(
      child: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 40, 20, 100),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 130),

              // TITRE
              Text(
                'ÉVÈNEMENTS',
                style: TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: jaune,
                ),
              ),

              const SizedBox(height: 20),

              // ONGLETS
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  _onglet(
                    'À venir',
                    !_afficherTermines,
                    () => setState(() => _afficherTermines = false),
                  ),
                  _onglet(
                    'Terminés',
                    _afficherTermines,
                    () => setState(() => _afficherTermines = true),
                  ),
                  _onglet(
                    'Mes événements',
                    _mesEvenements,
                    _basculerMesEvenements,
                    icone: Icons.person,
                  ),
                ],
              ),

              const SizedBox(height: 20),

              // TRI + BOUTON +
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  PopupMenuButton<String>(
                    color: const Color(0xFF1E1E1E),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(15),
                    ),
                    onSelected: (valeur) => setState(() => _tri = valeur),
                    itemBuilder: (_) => _optionsTri.map((option) {
                      final selectionne = option == _tri;
                      return PopupMenuItem<String>(
                        value: option,
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                option,
                                style: TextStyle(
                                  fontFamily: 'Poppins',
                                  fontSize: 12,
                                  fontWeight: selectionne
                                      ? FontWeight.bold
                                      : FontWeight.normal,
                                  color: selectionne ? jaune : Colors.white,
                                ),
                              ),
                            ),
                            if (selectionne)
                              Icon(Icons.check, color: jaune, size: 16),
                          ],
                        ),
                      );
                    }).toList(),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white),
                      ),
                      child: Icon(Icons.sort, color: jaune, size: 24),
                    ),
                  ),
                  OutlinedButton(
                    onPressed: _ajouterEvenement,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      side: const BorderSide(color: Colors.white),
                      shape: const CircleBorder(),
                      padding: const EdgeInsets.all(12),
                    ),
                    child: const Icon(Icons.add),
                  ),
                ],
              ),

              const SizedBox(height: 15),

              // CONTENU DE LA LISTE
              if (_chargement || _chargementMes)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(30),
                    child: CircularProgressIndicator(color: Color(0xFFFFDA1A)),
                  ),
                )
              else if (_erreur != null)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        const Text(
                          'Impossible de charger les événements.',
                          style: TextStyle(color: Colors.white70),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 10),
                        Text(
                          _erreur!,
                          style: const TextStyle(
                            color: Colors.white38,
                            fontSize: 11,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 15),
                        OutlinedButton(
                          onPressed: () {
                            setState(() {
                              _chargement = true;
                              _erreur = null;
                            });
                            _chargerEvenements();
                          },
                          child: const Text(
                            'Réessayer',
                            style: TextStyle(color: Colors.white),
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else if (liste.isEmpty)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 40),
                    child: Column(
                      children: [
                        const Icon(
                          Icons.event_busy,
                          size: 48,
                          color: Colors.white24,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _mesEvenements
                              ? 'Aucun événement auquel tu participes.'
                              : _afficherTermines
                              ? 'Aucun événement terminé.'
                              : 'Aucun événement à venir.',
                          style: const TextStyle(color: Colors.white54),
                        ),
                      ],
                    ),
                  ),
                )
              else
                ...liste.map(_carte),
            ],
          ),
        ),
      ),
    );
  }

  // ---------- LISTE ----------

  Widget _carte(Evenement evenement) {
    return EvenementListeCard(
      evenement: evenement,
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => EvenementDetailPage(
              evenement: evenement,
              onModifier: _modifierEvenement,
              onSupprimer: _supprimerEvenement,
            ),
          ),
        );
      },
    );
  }

  // ONGLET
  Widget _onglet(
    String titre,
    bool actif,
    VoidCallback onTap, {
    IconData? icone,
  }) {
    final couleurTexte = actif ? Colors.black : Colors.white;

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: actif ? jaune : Colors.white.withValues(alpha: 0.06),
          border: Border.all(color: actif ? jaune : Colors.white24),
          borderRadius: BorderRadius.circular(30),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icone != null) ...[
              Icon(icone, size: 14, color: couleurTexte),
              const SizedBox(width: 6),
            ],
            Text(
              titre,
              style: TextStyle(
                fontFamily: 'Poppins',
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: couleurTexte,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ---------- AJOUT / MODIFICATION / SUPPRESSION ----------

  String _formatHeure(TimeOfDay t) =>
      '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  int _calculerDuree(String heureDebut, String heureFin) {
    final debut = heureDebut.split(':');
    final fin = heureFin.split(':');

    final minutesDebut = int.parse(debut[0]) * 60 + int.parse(debut[1]);
    final minutesFin = int.parse(fin[0]) * 60 + int.parse(fin[1]);

    int duree = minutesFin - minutesDebut;

    if (duree < 0) {
      duree += 1440;
    }

    return duree;
  }

  // Calendrier et horloge en jaune / noir
  Widget _themeSombre(BuildContext context, Widget? child) {
    return Theme(
      data: ThemeData.dark().copyWith(
        colorScheme: ColorScheme.dark(
          primary: jaune,
          onPrimary: Colors.black,
          surface: const Color(0xFF1E1E1E),
          onSurface: Colors.white,
        ),
        datePickerTheme: DatePickerThemeData(
          backgroundColor: const Color(0xFF1E1E1E),
          headerBackgroundColor: jaune,
          headerForegroundColor: Colors.black,
          todayForegroundColor: WidgetStatePropertyAll(jaune),
          todayBorder: BorderSide(color: jaune),
        ),
        textButtonTheme: TextButtonThemeData(
          style: TextButton.styleFrom(foregroundColor: jaune),
        ),
      ),
      child: MediaQuery(
        data: MediaQuery.of(context).copyWith(alwaysUse24HourFormat: true),
        child: child!,
      ),
    );
  }

  // Bouton +
  Future<void> _ajouterEvenement() async {
    final nouveau = await _formulaire();

    if (nouveau == null) return;

    // Correspondance entre les types Flutter et Rekor
    generated.EventInputTypeEnum? typeApi;

    switch (nouveau.type) {
      case 'Entraînement':
        typeApi = generated.EventInputTypeEnum.entrainement;
        break;

      case 'Réunion':
        typeApi = generated.EventInputTypeEnum.runion;
        break;

      case 'Autres':
        typeApi = generated.EventInputTypeEnum.autre;
        break;

      default:
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Ce type d’événement n’est pas encore disponible.'),
          ),
        );
        return;
    }

    try {
      final nouvelEvent = generated.EventInput(
        date: nouveau.dateTime,
        duration: _calculerDuree(nouveau.heureDebut, nouveau.heureFin),
        place: nouveau.lieu,
        type: typeApi,
        name: nouveau.nom,
        description: nouveau.description,
      );

      await ApiClient.instance.createEvent(nouvelEvent);

      // On recharge les événements depuis Rekor
      await _chargerEvenements();

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Événement créé avec succès !')),
      );
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erreur lors de la création : $e')),
      );
    }
  }

  // Bouton MODIFIER (page détails)
  Future<Evenement?> _modifierEvenement(Evenement ancien) async {
    final modifie = await _formulaire(existant: ancien);
    if (modifie == null) return null;

    // Vérifier que l'événement possède bien ses identifiants
    if (modifie.id.isEmpty || modifie.group.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Impossible de modifier cet événement : identifiants manquants.',
          ),
        ),
      );
      return null;
    }

    // Conversion du type pour l'API
    generated.EventPatchInputTypeEnum? typeApi;

    switch (modifie.type) {
      case 'Entraînement':
        typeApi = generated.EventPatchInputTypeEnum.entrainement;
        break;

      case 'Réunion':
        typeApi = generated.EventPatchInputTypeEnum.runion;
        break;

      case 'Autres':
        typeApi = generated.EventPatchInputTypeEnum.autre;
        break;

      default:
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Ce type d’événement n’est pas encore pris en charge.',
            ),
          ),
        );
        return null;
    }

    try {
      // On n'envoie la date que si elle a vraiment changé
      // (le back plante actuellement sur la date dans le PATCH)
      final dateChangee = !modifie.dateTime.isAtSameMomentAs(ancien.dateTime);

      final input = generated.EventPatchInput(
        date: dateChangee ? modifie.dateTime : null,
        duration: _calculerDuree(modifie.heureDebut, modifie.heureFin),
        place: modifie.lieu,
        type: typeApi,
        name: modifie.nom,
        // Le back ignore les chaînes vides : on envoie un espace pour effacer.
        // (à retirer quand le back acceptera une description vide)
        description: modifie.description.trim().isEmpty
            ? ' '
            : modifie.description,
        group: modifie.group,
      );

      // Envoyer la modification à Rekor
      await ApiClient.instance.updateEvent(modifie.id, input);

      // Recharger les événements depuis le serveur
      await _chargerEvenements();

      if (!mounted) return modifie;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Événement modifié avec succès !')),
      );

      return modifie;
    } catch (e) {
      if (!mounted) return null;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erreur lors de la modification : $e')),
      );

      return null;
    }
  }

  // Bouton SUPPRIMER (page détails)
  Future<bool> _supprimerEvenement(Evenement evenement) async {
    final confirme = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF303030),
        title: const Text(
          'Supprimer l’évènement ?',
          style: TextStyle(color: Colors.white, fontFamily: 'Poppins'),
        ),
        content: const Text(
          'Cette action est définitive.',
          style: TextStyle(color: Colors.white70),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('ANNULER'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('SUPPRIMER', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirme != true) return false;

    try {
      await ApiClient.instance.deleteEvent(evenement.id);
      await _chargerEvenements();

      if (!mounted) return true;

      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Événement supprimé.')));
      return true;
    } catch (e) {
      if (!mounted) return false;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erreur lors de la suppression : $e')),
      );
      return false;
    }
  }

  // Formulaire commun : création ou modification
  Future<Evenement?> _formulaire({Evenement? existant}) async {
    final modif = existant != null;

    TimeOfDay? lireHeure(String h) {
      final p = h.split(':');
      if (p.length != 2) return null;
      final heure = int.tryParse(p[0]);
      final minute = int.tryParse(p[1]);
      if (heure == null || minute == null) return null;
      return TimeOfDay(hour: heure, minute: minute);
    }

    final nomCtrl = TextEditingController(text: existant?.nom ?? '');
    final descriptionCtrl = TextEditingController(
      text: existant?.description ?? '',
    );
    final equipe1Ctrl = TextEditingController(text: existant?.equipe1 ?? '');
    final equipe2Ctrl = TextEditingController(text: existant?.equipe2 ?? '');
    final lieuCtrl = TextEditingController(text: existant?.lieu ?? '');
    final arbitreCtrl = TextEditingController(text: existant?.arbitre ?? '');
    final dateCtrl = TextEditingController();
    final debutCtrl = TextEditingController(text: existant?.heureDebut ?? '');
    final finCtrl = TextEditingController(text: existant?.heureFin ?? '');

    int typeIndex = existant != null ? _types.indexOf(existant.type) : 0;
    if (typeIndex < 0) typeIndex = 0;

    final pageCtrl = PageController(
      viewportFraction: 0.55,
      initialPage: typeIndex,
    );

    DateTime? date;
    TimeOfDay? debut;
    TimeOfDay? fin;

    if (existant != null) {
      final dt = existant.dateTime;
      date = DateTime(dt.year, dt.month, dt.day);
      dateCtrl.text = '${dt.day} ${_mois[dt.month - 1]} ${dt.year}';
      debut = lireHeure(existant.heureDebut);
      fin = lireHeure(existant.heureFin);
    }

    return showModalBottomSheet<Evenement>(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF303030),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(25)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModal) {
            final type = _types[typeIndex];
            final estMatch =
                type == 'Match amical' || type == 'Match compétition';
            final aDescription = true;
            final aNom = true; // le nom est demandé pour tous les types

            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                20,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      modif ? 'Modifier l’évènement' : 'Créer un évènement',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: jaune,
                      ),
                    ),
                    const Divider(color: Color(0xFF444444), height: 12),
                    const SizedBox(height: 10),

                    // CARROUSEL DES TYPES
                    const Text(
                      'Type d’évènement :',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 13,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          icon: Icon(Icons.chevron_left, color: jaune),
                          onPressed: typeIndex == 0
                              ? null
                              : () => pageCtrl.previousPage(
                                  duration: const Duration(milliseconds: 250),
                                  curve: Curves.easeInOut,
                                ),
                        ),
                        Expanded(
                          child: SizedBox(
                            height: 36,
                            child: PageView.builder(
                              controller: pageCtrl,
                              itemCount: _types.length,
                              onPageChanged: (i) =>
                                  setModal(() => typeIndex = i),
                              itemBuilder: (_, i) {
                                final selectionne = i == typeIndex;
                                return GestureDetector(
                                  onTap: () => pageCtrl.animateToPage(
                                    i,
                                    duration: const Duration(milliseconds: 250),
                                    curve: Curves.easeInOut,
                                  ),
                                  child: Container(
                                    margin: const EdgeInsets.symmetric(
                                      horizontal: 4,
                                    ),
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: selectionne
                                          ? jaune
                                          : Colors.transparent,
                                      borderRadius: BorderRadius.circular(20),
                                      border: Border.all(
                                        color: selectionne
                                            ? jaune
                                            : Colors.white54,
                                      ),
                                    ),
                                    child: Text(
                                      _types[i],
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontFamily: 'Poppins',
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color: selectionne
                                            ? Colors.black
                                            : Colors.white70,
                                      ),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        ),
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          icon: Icon(Icons.chevron_right, color: jaune),
                          onPressed: typeIndex == _types.length - 1
                              ? null
                              : () => pageCtrl.nextPage(
                                  duration: const Duration(milliseconds: 250),
                                  curve: Curves.easeInOut,
                                ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 8),

                    // NOM (tous les types)
                    if (aNom)
                      _ligne('Nom :', _champTexte(nomCtrl, 'insérer un texte')),

                    // ÉQUIPES (matchs uniquement)
                    if (estMatch) ...[
                      _ligne(
                        'Équipe 1 :',
                        _champTexte(equipe1Ctrl, 'insérer un texte'),
                      ),
                      _ligne(
                        'Équipe 2 :',
                        _champTexte(equipe2Ctrl, 'insérer un texte'),
                      ),
                    ],

                    _ligne('Lieu :', _champTexte(lieuCtrl, 'insérer un texte')),

                    // ARBITRE (matchs uniquement)
                    if (estMatch)
                      _ligne(
                        'Arbitre :',
                        _champTexte(arbitreCtrl, 'insérer un texte'),
                      ),

                    _ligne(
                      'Date :',
                      _champTexte(
                        dateCtrl,
                        'JJ/MM/AAAA',
                        lectureSeule: true,
                        onTap: () async {
                          // Pas de date dans le passé : on commence à aujourd'hui
                          final maintenant = DateTime.now();
                          final aujourdhui = DateTime(
                            maintenant.year,
                            maintenant.month,
                            maintenant.day,
                          );
                          final depart =
                              (date != null && !date!.isBefore(aujourdhui))
                              ? date!
                              : aujourdhui;

                          final choix = await showDatePicker(
                            context: ctx,
                            initialDate: depart,
                            firstDate: aujourdhui,
                            lastDate: DateTime(2100),
                            builder: _themeSombre,
                          );
                          if (choix != null) {
                            date = choix;
                            dateCtrl.text =
                                '${choix.day} ${_mois[choix.month - 1]} ${choix.year}';
                          }
                        },
                      ),
                    ),

                    _ligne(
                      'Heure de début :',
                      _champTexte(
                        debutCtrl,
                        'HH:MM',
                        lectureSeule: true,
                        onTap: () async {
                          final choix = await showTimePicker(
                            context: ctx,
                            initialTime: debut ?? TimeOfDay.now(),
                            initialEntryMode: TimePickerEntryMode.input,
                            builder: _themeSombre,
                          );
                          if (choix != null) {
                            debut = choix;
                            debutCtrl.text = _formatHeure(choix);
                          }
                        },
                      ),
                    ),

                    _ligne(
                      'Heure de fin :',
                      _champTexte(
                        finCtrl,
                        'HH:MM',
                        lectureSeule: true,
                        onTap: () async {
                          final choix = await showTimePicker(
                            context: ctx,
                            initialTime: fin ?? TimeOfDay.now(),
                            initialEntryMode: TimePickerEntryMode.input,
                            builder: _themeSombre,
                          );
                          if (choix != null) {
                            fin = choix;
                            finCtrl.text = _formatHeure(choix);
                          }
                        },
                      ),
                    ),

                    // DESCRIPTION (facultative)
                    if (aDescription) ...[
                      const SizedBox(height: 7),
                      const Text(
                        'Description (facultative) :',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 8),
                      _champDescription(descriptionCtrl),
                    ],

                    const SizedBox(height: 20),

                    Align(
                      alignment: Alignment.centerRight,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _boutonAction('ANNULER', () => Navigator.pop(ctx)),
                          const SizedBox(width: 8),
                          _boutonAction(modif ? 'ENREGISTRER' : 'VALIDER', () {
                            final manque =
                                (aNom && nomCtrl.text.trim().isEmpty) ||
                                (estMatch &&
                                    (equipe1Ctrl.text.trim().isEmpty ||
                                        equipe2Ctrl.text.trim().isEmpty)) ||
                                lieuCtrl.text.trim().isEmpty ||
                                date == null ||
                                debut == null ||
                                fin == null;

                            if (manque) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Merci de remplir tous les champs.',
                                  ),
                                ),
                              );
                              return;
                            }

                            final d = date!;

                            // Interdit de créer / modifier vers une date passée
                            final debutChoisi = DateTime(
                              d.year,
                              d.month,
                              d.day,
                              debut!.hour,
                              debut!.minute,
                            );
                            if (debutChoisi.isBefore(DateTime.now())) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'L’évènement doit être dans le futur.',
                                  ),
                                ),
                              );
                              return;
                            }

                            Navigator.pop(
                              ctx,
                              Evenement(
                                id: existant?.id ?? '',
                                group: existant?.group ?? '',
                                nom: aNom ? nomCtrl.text.trim() : type,
                                type: type,
                                description: aDescription
                                    ? descriptionCtrl.text.trim()
                                    : '',
                                dateTime: DateTime(
                                  d.year,
                                  d.month,
                                  d.day,
                                  debut!.hour,
                                  debut!.minute,
                                ),
                                date: '${d.day} ${_mois[d.month - 1]}',
                                heureDebut: _formatHeure(debut!),
                                heureFin: _formatHeure(fin!),
                                duration: _calculerDuree(
                                  _formatHeure(debut!),
                                  _formatHeure(fin!),
                                ),
                                lieu: lieuCtrl.text.trim(),
                                ville: '',
                                equipe1: estMatch
                                    ? equipe1Ctrl.text.trim()
                                    : '',
                                equipe2: estMatch
                                    ? equipe2Ctrl.text.trim()
                                    : '',
                                arbitre: estMatch
                                    ? arbitreCtrl.text.trim()
                                    : '',
                                presents: List.of(existant?.presents ?? []),
                                absents: List.of(existant?.absents ?? []),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  // ---------- WIDGETS RÉUTILISABLES ----------

  Widget _ligne(
    String label,
    Widget champ, {
    int flexLabel = 5,
    int flexChamp = 6,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Expanded(
            flex: flexLabel,
            child: Text(
              label,
              style: const TextStyle(
                fontFamily: 'Poppins',
                fontSize: 13,
                color: Colors.white,
              ),
            ),
          ),
          Expanded(flex: flexChamp, child: champ),
        ],
      ),
    );
  }

  Widget _champTexte(
    TextEditingController controller,
    String indice, {
    bool lectureSeule = false,
    VoidCallback? onTap,
  }) {
    final bordure = OutlineInputBorder(
      borderRadius: BorderRadius.circular(20),
      borderSide: const BorderSide(color: Colors.white, width: 1),
    );

    return SizedBox(
      height: 34,
      child: TextField(
        controller: controller,
        readOnly: lectureSeule,
        onTap: onTap,
        style: const TextStyle(
          fontFamily: 'Poppins',
          fontSize: 12,
          color: Colors.white,
        ),
        decoration: InputDecoration(
          hintText: indice,
          hintStyle: const TextStyle(
            fontFamily: 'Poppins',
            fontSize: 12,
            color: Color(0xFF999999),
          ),
          contentPadding: const EdgeInsets.symmetric(horizontal: 12),
          enabledBorder: bordure,
          focusedBorder: bordure.copyWith(
            borderSide: BorderSide(color: jaune, width: 1),
          ),
        ),
      ),
    );
  }

  // Grand champ pour la description
  Widget _champDescription(TextEditingController controller) {
    final bordure = OutlineInputBorder(
      borderRadius: BorderRadius.circular(20),
      borderSide: const BorderSide(color: Colors.white, width: 1),
    );

    return TextField(
      controller: controller,
      maxLines: 4,
      style: const TextStyle(
        fontFamily: 'Poppins',
        fontSize: 12,
        color: Colors.white,
      ),
      decoration: InputDecoration(
        hintText: 'décrire l’évènement',
        hintStyle: const TextStyle(
          fontFamily: 'Poppins',
          fontSize: 12,
          color: Color(0xFF999999),
        ),
        contentPadding: const EdgeInsets.all(14),
        enabledBorder: bordure,
        focusedBorder: bordure.copyWith(
          borderSide: BorderSide(color: jaune, width: 1),
        ),
      ),
    );
  }

  Widget _boutonAction(String texte, VoidCallback onPressed) {
    return SizedBox(
      height: 30,
      child: OutlinedButton(
        onPressed: onPressed,
        style: OutlinedButton.styleFrom(
          backgroundColor: Colors.transparent,
          foregroundColor: Colors.white,
          side: const BorderSide(color: Colors.white, width: 1),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(10),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 14),
        ),
        child: Text(
          texte,
          style: const TextStyle(
            fontFamily: 'Poppins',
            fontSize: 9,
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
    );
  }
}
