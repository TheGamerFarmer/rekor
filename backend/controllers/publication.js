require('../db/db');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { isValidObjectId } = require('mongoose');
const { wrapAsync, toPublicPublication } = require('./services/shared');
const { authenticate, authorize } = require('./services/auth-middleware');
const publicationService = require('./services/publicationService');
const Association = require('../db/models/association');
const { USER_ROLE } = require('../db/enums');

/**
 * Creates and returns an Express router that handles message-related endpoints
 * nested under `/group/:groupId/messages`.
 * All routes are rate-limited. The controller validates inputs and delegates
 * business logic to messageService. Group membership is enforced by the
 * verifyGroup middleware.
 *
 * Routes:
 * - `GET    /`      — List all messages in the group (requires authentication + membership)
 * - `GET    /:id`   — Get a message by its MongoDB ObjectId (requires authentication + membership)
 * - `POST   /`      — Create a new message (requires authentication + membership)
 * - `PATCH  /:id`   — Update a message (requires authentication + membership, must be author)
 * - `DELETE /:id`   — Delete a message (requires authentication + membership, must be author or admin)
 *
 * @param {{ limit?: number, windowMs?: number }} [options]
 * @param {number} [options.limit=100]    Max requests per window per IP.
 * @param {number} [options.windowMs=60000] Rate-limit window in milliseconds.
 * @returns {import('express').Router}
 */
function createPublicationsRouter({ limit = 100, windowMs = 60_000 } = {}) {
  const router = express.Router();

  router.use(
    rateLimit({
      windowMs,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Trop de requêtes, réessaie plus tard' },
    }),
  );

  // Returns all messages in the group.
  // Response: array of { id, body, author, date }.
  router.get(
    '/',
    wrapAsync(async (req, res) => {
      const publications = await publicationService.getAllPublications();
      res.json(publications.map(toPublicPublication));
    }),
  );

  // Returns a single message identified by its MongoDB ObjectId.
  // Returns 400 for a malformed id, 404 if not found.
  // Response: { id, body, author, date }.
  router.get(
    '/:id',
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });

      const publication = await publicationService.getPublicationById(req.params.id);
      if (!publication) return res.status(404).json({ message: 'Publication introuvable' });

      res.json(toPublicPublication(publication));
    }),
  );

  // Creates a new message in the group from the request body.
  // The body field is required.
  // Returns 201 on success, 409 if an identical message already exists.
  router.post(
    '/',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      let { title, summary, body, association } = req.body;

      if (typeof title !== 'string' || !title)
        return res.status(400).json({ message: 'Title invalide' });
      if (typeof summary !== 'string' || !summary)
        return res.status(400).json({ message: 'Summary invalide' });
      if (typeof body !== 'string' || !body)
        return res.status(400).json({ message: 'Body invalide' });
      if (!isValidObjectId(association))
        return res.status(400).json({ message: 'Association invalide' });

      association = await Association.findOne({ _id: { $eq: association } });
      if (!association) return res.status(404).json({ message: 'Association introuvable' });

      const result = await publicationService.createPublication({
        title,
        summary,
        body,
        association,
      });

      if (result.error === 'DUPLICATE')
        return res.status(409).json({ message: 'Ce message existe déjà' });

      res.status(201).end();
    }),
  );

  // Updates the body of an existing message. Only the author can update it.
  // Returns 204 on success, 403 if not author, 404 if the message is not found.
  router.patch(
    '/:id',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });

      let { title, summary, body, association } = req.body;

      if (typeof title !== 'string' || !title)
        return res.status(400).json({ message: 'Title invalide' });
      if (typeof body !== 'string' || !body)
        return res.status(400).json({ message: 'Body invalide' });
      if (typeof summary !== 'string' || !summary)
        return res.status(400).json({ message: 'Summary invalide' });
      if (!isValidObjectId(association))
        return res.status(400).json({ message: 'Association invalide' });

      association = await Association.findOne({ _id: { $eq: association } });
      if (!association) return res.status(404).json({ message: 'Association introuvable' });

      const result = await publicationService.updatePublication(req.params.id, {
        title,
        summary,
        body,
        association,
      });

      if (result.error === 'USER_NOT_OWNER')
        return res.status(403).json({ message: "Vous n'êtes pas l'auteur de ce message" });
      if (result.error === 'MESSAGE_NOT_FOUND')
        return res.status(404).json({ message: 'Message introuvable' });

      res.status(204).end();
    }),
  );

  // Deletes a message. Only the author or an administrator can delete it.
  // Returns 204 on success, 403 if not author/admin, 404 if not found.
  router.delete(
    '/:id',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });

      const result = await publicationService.deletePublication(req.params.id);

      if (result.error === 'USER_NOT_OWNER')
        return res.status(403).json({ message: "Vous n'êtes pas l'auteur de ce message" });
      if (result.error === 'MESSAGE_NOT_FOUND')
        return res.status(404).json({ message: 'Message introuvable' });

      res.status(204).end();
    }),
  );

  return router;
}

module.exports = createPublicationsRouter;
