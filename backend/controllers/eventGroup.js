require('../db/db');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { isValidObjectId } = require('mongoose');
const { wrapAsync, toPublicGroup } = require('./services/shared');
const { authenticate, authorize } = require('./services/auth-middleware');
const { USER_ROLE } = require('../db/enums');
const eventGroupService = require('./services/eventGroupService');
const eventService = require('./services/eventService');
const groupService = require('./services/groupService');
const { patchGroupHandler, getMembersHandler, deleteMembersHandler } = require('./group');

function createEventGroupRouter({ limit = 100, windowMs = 60_000 } = {}) {
  const router = express.Router({ mergeParams: true });

  router.use(
    rateLimit({
      windowMs,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Trop de requêtes, réessaie plus tard' },
    }),
  );

  const verifyEvent = wrapAsync(async (req, res, next) => {
    if (!isValidObjectId(req.params.eventId))
      return res.status(400).json({ message: 'Event invalide' });

    const event = await eventService.getEventById(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Évènement introuvable' });

    const group = await groupService.getGroupById(event.group);

    const members = await groupService.getGroupMembers(group._id);
    if (!members.data.some((member) => member._id.toString() === req.auth.sub))
      return res.status(403).json({ message: "Vous n'appartenez pas à ce groupe" });

    req.event = event;

    return next();
  });

  // Returns all sub-groups of the event.
  // Response: array of { id, name, owner }.
  router.get(
    '/',
    authenticate,
    verifyEvent,
    wrapAsync(async (req, res) => {
      const eventGroups = await eventGroupService.getAllGroupOfEvent(req.event._id);

      const groups = [];
      for (let eventGroup of eventGroups)
        groups.push(await groupService.getGroupById(eventGroup.group));

      res.json(groups.map(toPublicGroup));
    }),
  );

  // Returns a single sub-group of the event identified by its MongoDB ObjectId.
  // Returns 400 for a malformed id, 404 if not found.
  // Response: { id, name, owner }.
  router.get(
    '/:id',
    authenticate,
    verifyEvent,
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const result = await eventGroupService.getGroupById(req.event._id, req.params.id);
      if (!result) return res.status(404).json({ message: 'Groupe introuvable dans l’évènement' });

      res.json(toPublicGroup(result));
    }),
  );

  // Creates a new sub-group within the event. Field name is required.
  // An optional members array of user ObjectIds can be provided; all must belong
  // to the event's main group.
  // Returns 201 on success, 403 if a member is not in the event, 409 if duplicate.
  router.post(
    '/',
    authenticate,
    authorize(USER_ROLE.ADHERENT),
    verifyEvent,
    wrapAsync(async (req, res) => {
      const { name, members } = req.body;

      let errorMessage;

      if (!name) errorMessage = 'Nom invalide';

      if (errorMessage) return res.status(400).json({ message: errorMessage });

      if (members && members.length > 0)
        for (const userId of members)
          if (!isValidObjectId(userId))
            return res.status(400).json({ message: `Identifiant de membre invalide : ${userId}` });

      const result = await eventGroupService.createGroup(req.event._id, {
        name,
        owner: req.auth.sub,
        members,
      });

      if (result.error === 'MEMBER_NOT_IN_EVENT')
        return res
          .status(403)
          .json({ message: "Un ou plusieurs membres n'appartiennent pas à l'évènement" });
      if (result.error === 'USER_NOT_FOUND')
        return res.status(404).json({ message: 'Utilisateur introuvable' });
      if (result.error === 'MEMBER_NOT_FOUND')
        return res.status(404).json({ message: 'Un ou plusieurs membres introuvables' });
      if (result.error === 'DUPLICATE')
        return res.status(409).json({ message: 'Ce groupe existe déjà' });

      res.status(201).end();
    }),
  );

  router.patch('/:id', authenticate, authorize(USER_ROLE.ADHERENT), verifyEvent, patchGroupHandler);

  // Deletes a sub-group from the event. Only the sub-group owner can delete it.
  // Returns 204 on success, 400 for a malformed id, 403 if not owner, 404 if not found in event.
  router.delete(
    '/:id',
    authenticate,
    authorize(USER_ROLE.ADHERENT),
    verifyEvent,
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const result = await eventGroupService.deleteGroup(
        req.event._id,
        req.params.id,
        req.auth.sub,
      );

      if (result.error === 'USER_NOT_OWNER')
        return res.status(403).json({ message: "Vous n'êtes pas propriétaire de ce groupe" });
      if (result.error === 'GROUP_NOT_IN_EVENT')
        return res.status(404).json({ message: "Ce groupe n'appartient pas à cet évènement" });
      if (result.error === 'GROUP_NOT_FOUND')
        return res.status(404).json({ message: 'Groupe introuvable' });

      res.status(204).end();
    }),
  );

  // Returns the list of members of a sub-group identified by its MongoDB ObjectId.
  // Response: array of user objects via toPublicGroupMember.
  router.get('/:id/members', authenticate, verifyEvent, getMembersHandler);

  // Adds a user to a sub-group. Only the sub-group owner can add members.
  // The user must already belong to the event's main group.
  // Returns 201 on success, 403 if not owner or user not in event,
  // 404 if group/user not found, 409 if already a member.
  router.post(
    '/:id/members/:userId',
    authenticate,
    authorize(USER_ROLE.ADHERENT),
    verifyEvent,
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });
      if (!isValidObjectId(req.params.userId))
        return res.status(400).json({ message: "Identifiant d'utilisateur invalide" });

      const result = await eventGroupService.addMemberToGroup(
        req.event._id,
        req.params.id,
        req.params.userId,
        req.auth.sub,
      );

      if (result.error === 'USER_NOT_IN_EVENT')
        return res.status(403).json({ message: "L'utilisateur n'appartient pas à l'évènement" });
      if (result.error === 'USER_NOT_OWNER')
        return res.status(403).json({ message: "Vous n'êtes pas propriétaire de ce groupe" });
      if (result.error === 'GROUP_NOT_FOUND')
        return res.status(404).json({ message: 'Groupe introuvable' });
      if (result.error === 'USER_NOT_FOUND')
        return res.status(404).json({ message: 'Utilisateur introuvable' });
      if (result.error === 'DUPLICATE')
        return res.status(409).json({ message: 'Cet utilisateur est déjà dans ce groupe' });

      res.status(201).end();
    }),
  );

  // Removes a user from a sub-group. The sub-group owner can remove anyone; a member can remove themselves.
  // If the removed user was the owner, ownership is reassigned to the highest-ranked remaining member.
  // Returns 204 on success, 403 if not owner and not self, 404 if group/user/membership not found.
  router.delete('/:id/members/:userId', authenticate, verifyEvent, deleteMembersHandler);

  return router;
}

module.exports = createEventGroupRouter;
