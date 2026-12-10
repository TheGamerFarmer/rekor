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
 * Creates and returns an Express router that handles publication-related endpoints
 * mounted at `/publication`.
 * All routes are rate-limited. The controller validates inputs and delegates
 * business logic to publicationService.
 *
 * Routes:
 * - `GET    /`      — List all publications
 * - `GET    /:id`   — Get a publication by its MongoDB ObjectId
 * - `POST   /`      — Create a new publication (requires Entraineur role or above)
 * - `PATCH  /:id`   — Update a publication (requires Entraineur role or above)
 * - `DELETE /:id`   — Delete a publication (requires Entraineur role or above)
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

  // Returns all publications.
  // Response: array of { id, title, summary, body, association, date }.
  router.get(
    '/',
    wrapAsync(async (req, res) => {
      const publications = await publicationService.getAllPublications();
      res.json(publications.map(toPublicPublication));
    }),
  );

  // Returns a single publication identified by its MongoDB ObjectId.
  // Returns 400 for a malformed id, 404 if not found.
  // Response: { id, title, summary, body, association, date }.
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

  // Creates a new publication from the request body.
  // The title, summary, body, and association fields are required.
  // Returns 201 on success, 409 if an identical publication already exists.
  router.post(
    '/',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      let { title, summary, body, date, association } = req.body;

      if (typeof title !== 'string' || !title)
        return res.status(400).json({ message: 'Titre invalide' });
      if (typeof summary !== 'string' || !summary)
        return res.status(400).json({ message: 'Résumé invalide' });
      if (typeof body !== 'string' || !body)
        return res.status(400).json({ message: 'Corps invalide' });
      if (typeof date !== 'string' || !date)
        return res.status(400).json({ message: 'Date invalide' });
      if (!isValidObjectId(association))
        return res.status(400).json({ message: 'Association invalide' });

      association = await Association.findOne({ _id: { $eq: association } });
      if (!association) return res.status(404).json({ message: 'Association introuvable' });

      const result = await publicationService.createPublication({
        title,
        summary,
        body,
        date: new Date(date),
        association,
      });

      if (result.error === 'DUPLICATE')
        return res.status(409).json({ message: 'Cette publication existe déjà' });

      res.status(201).end();
    }),
  );

  // Partially updates a publication.
  // Returns 204 on success, 404 if the publication is not found.
  router.patch(
    '/:id',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });

      let { title, summary, body, date, association } = req.body;

      if (title !== undefined && (typeof title !== 'string' || !title))
        return res.status(400).json({ message: 'Titre invalide' });
      if (summary !== undefined && (typeof summary !== 'string' || !summary))
        return res.status(400).json({ message: 'Résumé invalide' });
      if (body !== undefined && (typeof body !== 'string' || !body))
        return res.status(400).json({ message: 'Corps invalide' });
      if (date !== undefined && (typeof date !== 'string' || !date))
        return res.status(400).json({ message: 'Date invalide' });
      if (date) date = new Date(date);
      if (association !== undefined) {
        if (!isValidObjectId(association))
          return res.status(400).json({ message: 'Association invalide' });

        association = await Association.findOne({ _id: { $eq: association } });
        if (!association) return res.status(404).json({ message: 'Association introuvable' });
      }

      const result = await publicationService.updatePublication(req.params.id, {
        title,
        summary,
        body,
        date,
        association,
      });

      if (result.error === 'PUBLICATION_NOT_FOUND')
        return res.status(404).json({ message: 'Publication introuvable' });

      res.status(204).end();
    }),
  );

  // Deletes a publication.
  // Returns 204 on success, 404 if not found.
  router.delete(
    '/:id',
    authenticate,
    authorize(USER_ROLE.ENTRAINEUR),
    wrapAsync(async (req, res) => {
      if (!isValidObjectId(req.params.id))
        return res.status(400).json({ message: 'Identifiant invalide' });

      const result = await publicationService.deletePublication(req.params.id);

      if (result.error === 'PUBLICATION_NOT_FOUND')
        return res.status(404).json({ message: 'Publication introuvable' });

      res.status(204).end();
    }),
  );

  return router;
}

module.exports = createPublicationsRouter;
