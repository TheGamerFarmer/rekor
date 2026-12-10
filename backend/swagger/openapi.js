// @ts-check
const { z } = require('zod');
const {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} = require('@asteasolutions/zod-to-openapi');
const { USER_ROLE, USER_PRONOUN, EVENT_TYPE } = require('../db/enums');
const { version } = require('../package.json');

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

// ---------- Schémas ----------
const HealthResponse = z
  .object({
    status: z.string().openapi({ example: 'ok' }),
  })
  .openapi('HealthResponse');

const Id = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const Role = z.enum(Object.values(USER_ROLE));
const Pronoun = z.enum(Object.values(USER_PRONOUN));

const RegisterInput = z
  .object({
    name: z.string().min(1).openapi({ example: 'Lovelace' }),
    firstName: z.string().min(1).openapi({ example: 'Ada' }),
    email: z.email().openapi({ example: 'ada@exemple.fr' }),
    password: z.string().min(1).openapi({ example: 'motdepasse' }),
    associationName: z
      .string()
      .min(1)
      .openapi({ example: 'Gières Volley-Ball', description: 'Nom de l’association' }),
    pronoun: Pronoun.openapi({ example: 'Elle' }),
    phoneNumber: z.string().optional().openapi({ example: '0612345678' }),
    birthday: z.iso.date().optional().openapi({ example: '1815-12-10' }),
    medicalCertificate: z.boolean(),
    rightOfPublicity: z.boolean(),
  })
  .openapi('RegisterInput');

const UpdateProfileInput = z
  .object({
    email: z.email().optional().openapi({ example: 'ada@exemple.fr' }),
    name: z.string().min(1).optional().openapi({ example: 'Lovelace' }),
    firstName: z.string().min(1).optional().openapi({ example: 'Ada' }),
    phoneNumber: z.string().optional().openapi({ example: '0612345678' }),
    birthday: z.iso.date().optional().openapi({ example: '1815-12-10' }),
    pronoun: Pronoun.optional().openapi({ example: 'Elle' }),
    medicalCertificate: z.boolean().optional().openapi({ example: false }),
    rightOfPublicity: z.boolean().optional().openapi({ example: false }),
  })
  .openapi('UpdateProfileInput');

const AdminUpdateProfileInput = UpdateProfileInput.extend({
  role: Role.openapi({ example: USER_ROLE.ADHERENT }),
}).openapi('AdminUpdateProfileInput');

const LoginInput = z
  .object({
    email: z.email().openapi({ example: 'ada@exemple.fr' }),
    password: z.string().min(1).openapi({ example: 'motdepasse' }),
    associationName: z
      .string()
      .min(1)
      .openapi({ example: 'Gières Volley-Ball', description: 'Nom de l’association' }),
  })
  .openapi('LoginInput');

const RefreshTokenInput = z
  .object({
    refresh_token: z.string().min(1),
  })
  .openapi('RefreshTokenInput');

const ChangePasswordInput = z
  .object({
    old_password: z.string().min(1).openapi({ example: 'ancien-mot-de-passe' }),
    new_password: z.string().min(1).openapi({ example: 'nouveau-mot-de-passe' }),
  })
  .openapi('ChangePasswordInput');

const UserListItem = z
  .object({
    id: Id,
    name: z.string(),
    firstName: z.string().optional(),
    email: z.email(),
  })
  .openapi('UserListItem');

const UserDetails = UserListItem.extend({
  role: Role,
  pronoun: Pronoun,
  phoneNumber: z.string().optional(),
  birthday: z.iso.datetime().optional(),
  medicalCertificate: z.boolean(),
  rightOfPublicity: z.boolean(),
}).openapi('UserDetails');

const MedicalCertificate = z
  .object({
    id: Id,
    filename: z.string().openapi({
      description: 'Nom original du fichier téléchargé',
      example: 'certificat.pdf',
    }),
    upload_date: z.iso.datetime(),
    certificate_date: z.string().openapi({ example: '2025-03-15' }),
  })
  .openapi('MedicalCertificate');

const Association = z
  .object({
    _id: Id,
    name: z.string(),
    address: z.string(),
  })
  .openapi('Association');

const PublicationId = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const PublicationDetails = z
  .object({
    id: PublicationId,
    title: z.string().openapi({ example: 'Tournoi inter-clubs' }),
    summary: z.string().openapi({ example: 'Résumé du tournoi à venir' }),
    body: z.string().openapi({ example: 'Le tournoi aura lieu le samedi 20 mars…' }),
    date: z.string().openapi({ example: '2025-03-15T10:30:00.000Z' }),
  })
  .openapi('PublicationDetails');

const PublicationInput = z
  .object({
    title: z.string().min(1).openapi({ example: 'Tournoi inter-clubs' }),
    summary: z.string().min(1).openapi({ example: 'Résumé du tournoi à venir' }),
    body: z.string().min(1).openapi({ example: 'Le tournoi aura lieu le samedi 20 mars…' }),
    date: z.iso.datetime().openapi({ example: '2025-03-15T10:30:00.000Z' }),
    association: Id.openapi({ example: '6ac8c78e50318b28d457048f' }),
  })
  .openapi('PublicationInput');

const PublicationPatchInput = z
  .object({
    title: z.string().min(1).optional().openapi({ example: 'Tournoi inter-clubs' }),
    summary: z.string().min(1).optional().openapi({ example: 'Résumé du tournoi à venir' }),
    body: z
      .string()
      .min(1)
      .optional()
      .openapi({ example: 'Le tournoi aura lieu le samedi 20 mars…' }),
    date: z.iso.datetime().optional().openapi({ example: '2025-03-15T10:30:00.000Z' }),
    association: Id.optional().openapi({ example: '6ac8c78e50318b28d457048f' }),
  })
  .openapi('PublicationPatchInput');

const LoginResponse = z
  .object({
    access_token: z.string(),
    refresh_token: z.string(),
  })
  .openapi('LoginResponse');

registry.registerComponent('securitySchemes', 'BearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

const ErrorResponse = z.object({ message: z.string() }).openapi('ErrorResponse');

/** @param {import('zod').ZodType} schema */
const json = (schema) => ({ 'application/json': { schema } });
/** @param {string} description */
const failure = (description) => ({ description, content: json(ErrorResponse) });

const EventId = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const EventType = z.enum(Object.values(EVENT_TYPE)).openapi({ example: 'Entrainement' });

const EventListItem = z
  .object({
    id: EventId,
    name: z.string().openapi({ example: 'Entraînement du lundi' }),
    date: z.iso.datetime().openapi({ example: '2025-03-15T00:00:00.000Z' }),
    duration: z.number().openapi({ example: 90 }),
    place: z.string().openapi({ example: 'Gymnase municipal' }),
    type: EventType,
    description: z.string().openapi({ example: 'Entraînement hebdomadaire' }),
    group: EventId,
  })
  .openapi('EventListItem');

const EventDetails = EventListItem.openapi('EventDetails');

const UserId = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const GroupId = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const GroupDetails = z
  .object({
    id: GroupId,
    name: z.string().openapi({ example: 'Équipe A' }),
    owner: UserId,
  })
  .openapi('GroupDetails');

const GroupInput = z
  .object({
    name: z.string().min(1).openapi({ example: 'Équipe A' }),
    members: z
      .array(UserId)
      .optional()
      .openapi({ example: ['6ac8c78e50318b28d457048f'] }),
  })
  .openapi('GroupInput');

const EventGroupInput = z
  .object({
    name: z.string().min(1).openapi({ example: 'Sous-groupe 1' }),
    members: z
      .array(UserId)
      .optional()
      .openapi({ example: ['6ac8c78e50318b28d457048f'] }),
  })
  .openapi('EventGroupInput');

const GroupPatchInput = z
  .object({
    name: z.string().min(1).optional().openapi({ example: 'Équipe B' }),
    owner: UserId.optional(),
  })
  .openapi('GroupPatchInput');

const EventInput = z
  .object({
    date: z.iso.datetime().openapi({ example: '2025-03-15T00:00:00.000Z' }),
    duration: z.number().openapi({ example: 90 }),
    place: z.string().min(1).openapi({ example: 'Gymnase municipal' }),
    type: EventType,
    name: z.string().min(1).openapi({ example: 'Entraînement du lundi' }),
    description: z.string().min(1).openapi({ example: 'Entraînement hebdomadaire' }),
  })
  .openapi('EventInput');

const EventPatchInput = z
  .object({
    date: z.iso.datetime().optional().openapi({ example: '2025-03-15T00:00:00.000Z' }),
    duration: z.number().optional().openapi({ example: 90 }),
    place: z.string().min(1).optional().openapi({ example: 'Gymnase municipal' }),
    type: EventType.optional(),
    name: z.string().min(1).optional().openapi({ example: 'Entraînement du lundi' }),
    description: z.string().min(1).optional().openapi({ example: 'Entraînement hebdomadaire' }),
    group: EventId.optional(),
  })
  .openapi('EventPatchInput');

const MessageId = z
  .string()
  .regex(/^[0-9a-f]{24}$/)
  .openapi({ example: '6ac8c78e50318b28d457048f' });

const MessageDetails = z
  .object({
    id: MessageId,
    body: z.string().openapi({ example: 'Bonjour tout le monde !' }),
    author: UserId,
    date: z.string().openapi({ example: '2025-03-15T10:30:00.000Z' }),
  })
  .openapi('MessageDetails');

const MessageInput = z
  .object({
    body: z.string().min(1).openapi({ example: 'Bonjour tout le monde !' }),
  })
  .openapi('MessageInput');

const RegisterParticipationInput = z
  .object({
    participate: z.enum(['true', 'false']).openapi({ example: 'true' }),
  })
  .openapi('RegisterParticipationInput');

const ParticipantListItem = z
  .object({
    id: Id,
    event: EventId,
    participe: z.boolean().openapi({ example: true }),
    user: UserId,
  })
  .openapi('ParticipantListItem');

// ---------- Routes ----------
registry.registerPath({
  method: 'get',
  path: '/',
  operationId: 'getHealth',
  tags: ['Health'],
  summary: 'Health check',
  responses: {
    200: {
      description: 'Le serveur répond',
      content: { 'application/json': { schema: HealthResponse } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/users',
  operationId: 'listUsers',
  tags: ['Users'],
  summary: 'Liste les utilisateurs',
  responses: {
    200: { description: 'Les utilisateurs', content: json(z.array(UserListItem)) },
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/roles',
  operationId: 'listUserRoles',
  tags: ['Users'],
  summary: 'Liste les rôles utilisateurs disponibles',
  security: [{ BearerAuth: [] }],
  responses: {
    200: { description: 'Les rôles disponibles', content: json(z.array(Role)) },
    401: failure('Authentification requise ou token invalide'),
    403: failure('Accès réservé aux administrateurs'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/association',
  operationId: 'listAssociations',
  tags: ['Associations'],
  summary: 'Liste les associations',
  responses: {
    200: { description: 'Les associations', content: json(z.array(Association)) },
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/me',
  operationId: 'getMyProfile',
  tags: ['Users'],
  summary: 'Récupère le profil de l’utilisateur authentifié',
  security: [{ BearerAuth: [] }],
  responses: {
    200: { description: 'Le profil utilisateur', content: json(UserDetails) },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/users/me',
  operationId: 'updateMyProfile',
  tags: ['Users'],
  summary: 'Modifie les informations du profil authentifié',
  security: [{ BearerAuth: [] }],
  request: { body: { required: true, content: json(UpdateProfileInput) } },
  responses: {
    204: { description: 'Profil modifié, sans contenu de réponse' },
    400: failure('Requête invalide'),
    401: failure('Authentification requise ou token invalide'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/users/me',
  operationId: 'deleteMyProfile',
  tags: ['Users'],
  summary: 'Supprime le compte authentifié',
  description:
    'Supprime le compte, les refresh tokens, les appartenances aux groupes, ' +
    'les participations aux événements et transfère la propriété des groupes.',
  security: [{ BearerAuth: [] }],
  responses: {
    204: { description: 'Compte supprimé, sans contenu de réponse' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Interdiction de supprimer le dernier administrateur'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/users/me/password',
  operationId: 'changeMyPassword',
  tags: ['Users'],
  summary: 'Modifie le mot de passe du compte authentifié',
  security: [{ BearerAuth: [] }],
  request: { body: { required: true, content: json(ChangePasswordInput) } },
  responses: {
    204: { description: 'Mot de passe modifié, sans contenu de réponse' },
    400: failure('Requête invalide'),
    401: failure('Authentification requise ou ancien mot de passe incorrect'),
    404: failure('Utilisateur introuvable'),
    409: failure('Le mot de passe a été modifié simultanément'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/me/certificate',
  operationId: 'listMyMedicalCertificates',
  tags: ['Users'],
  summary: 'Liste les certificats médicaux du compte authentifié',
  security: [{ BearerAuth: [] }],
  responses: {
    200: {
      description: 'Les certificats médicaux du compte',
      content: json(z.array(MedicalCertificate)),
    },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/me/certificate',
  operationId: 'uploadMyMedicalCertificate',
  tags: ['Users'],
  summary: 'Ajoute un certificat médical au compte authentifié',
  security: [{ BearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: z.object({
            file: z.string().openapi({ format: 'binary' }),
            certificateDate: z.string().openapi({ example: '2025-03-15' }),
          }),
        },
      },
    },
  },
  responses: {
    201: { description: 'Certificat médical ajouté, sans contenu de réponse' },
    400: {
      description: 'Fichier manquant ou type de fichier non accepté',
      content: json(z.string().openapi({ example: 'Fichier manquant' })),
    },
    401: failure('Authentification requise ou token invalide'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/me/certificate/download',
  operationId: 'downloadMyMedicalCertificate',
  tags: ['Users'],
  summary: 'Télécharge un certificat médical du compte authentifié',
  security: [{ BearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: json(z.object({ certificate_id: Id })),
    },
  },
  responses: {
    200: {
      description: 'Le fichier du certificat médical',
      content: {
        'application/pdf': { schema: z.string().openapi({ format: 'binary' }) },
        'image/jpeg': { schema: z.string().openapi({ format: 'binary' }) },
        'image/png': { schema: z.string().openapi({ format: 'binary' }) },
      },
    },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    404: failure('Certificat médical non trouvé'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/users/me/certificate',
  operationId: 'deleteMyMedicalCertificate',
  tags: ['Users'],
  summary: 'Supprime un certificat médical du compte authentifié',
  security: [{ BearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: json(z.object({ certificate_id: Id })),
    },
  },
  responses: {
    204: { description: 'Certificat médical supprimé, sans contenu de réponse' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    404: failure('Certificat médical non trouvé'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/{id}',
  operationId: 'getUser',
  tags: ['Users'],
  summary: 'Récupère un utilisateur par son identifiant',
  request: { params: z.object({ id: Id }) },
  responses: {
    200: { description: "L'utilisateur", content: json(UserDetails) },
    400: failure('Identifiant invalide'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/users/{id}',
  operationId: 'updateUser',
  tags: ['Users'],
  summary: 'Modifie le profil d’un utilisateur',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: Id }),
    body: { required: true, content: json(AdminUpdateProfileInput) },
  },
  responses: {
    204: { description: 'Profil modifié, sans contenu de réponse' },
    400: failure('Identifiant ou rôle invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Accès interdit ou modification de son propre profil'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/{id}/validate',
  operationId: 'validateUser',
  tags: ['Users'],
  summary: 'Valide un compte visiteur et le passe au rôle Adhérent',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: Id }) },
  responses: {
    204: { description: 'Utilisateur validé, sans contenu de réponse' },
    400: failure('Identifiant invalide ou utilisateur déjà validé'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Accès réservé aux administrateurs'),
    404: failure('Utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/{id}/certificate/download',
  operationId: 'downloadUserMedicalCertificate',
  tags: ['Users'],
  summary: 'Télécharge le certificat médical d’un utilisateur',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: Id }),
    body: {
      required: true,
      content: json(z.object({ certificate_id: Id })),
    },
  },
  responses: {
    200: {
      description: 'Le fichier du certificat médical',
      content: {
        'application/pdf': { schema: z.string().openapi({ format: 'binary' }) },
        'image/jpeg': { schema: z.string().openapi({ format: 'binary' }) },
        'image/png': { schema: z.string().openapi({ format: 'binary' }) },
      },
    },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Accès réservé aux administrateurs'),
    404: failure('Certificat médical non trouvé'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  operationId: 'register',
  tags: ['Authentication'],
  summary: 'Crée un compte et l’inscrit dans l’association indiquée',
  request: { body: { required: true, content: json(RegisterInput) } },
  responses: {
    201: { description: 'Compte créé, sans contenu de réponse' },
    400: failure('Requête invalide'),
    409: failure('E-mail déjà utilisé ou utilisateur déjà inscrit à cette association'),
    404: failure('Association introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  operationId: 'login',
  tags: ['Authentication'],
  summary: 'Authentifie l’utilisateur dans l’association indiquée et renvoie les tokens',
  request: { body: { required: true, content: json(LoginInput) } },
  responses: {
    200: { description: 'Utilisateur authentifié', content: json(LoginResponse) },
    400: failure('Requête invalide'),
    401: failure('E-mail ou mot de passe incorrect'),
    404: failure('Association introuvable'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne ou configuration d’authentification indisponible'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  operationId: 'refreshTokens',
  tags: ['Authentication'],
  summary: 'Renouvelle les tokens à partir d’un refresh token valide',
  request: { body: { required: true, content: json(RefreshTokenInput) } },
  responses: {
    200: { description: 'Nouvelle paire de tokens', content: json(LoginResponse) },
    400: failure('Requête invalide'),
    401: failure('Refresh token invalide ou expiré'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne ou configuration d’authentification indisponible'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  operationId: 'logout',
  tags: ['Authentication'],
  summary: 'Révoque la session liée au refresh token',
  request: { body: { required: true, content: json(RefreshTokenInput) } },
  responses: {
    204: { description: 'Session révoquée, sans contenu de réponse' },
    400: failure('Requête invalide'),
    401: failure('Refresh token invalide ou expiré'),
    429: failure('Trop de requêtes'),
    503: failure('Base de données indisponible'),
    500: failure('Erreur interne ou configuration d’authentification indisponible'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/event',
  operationId: 'listEvents',
  tags: ['Events'],
  summary: 'Lists events',
  security: [{ BearerAuth: [] }],
  responses: {
    200: { description: 'The events', content: json(z.array(EventListItem)) },
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/event/{id}',
  operationId: 'getEvent',
  tags: ['Events'],
  summary: 'Retrieves an event by its identifier',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: EventId }) },
  responses: {
    200: { description: 'The event', content: json(EventDetails) },
    400: failure('Invalid identifier'),
    401: failure('Authentication required, invalid token, or user not a member of the event group'),
    403: failure('Insufficient permissions'),
    404: failure('Event not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/event',
  operationId: 'createEvent',
  tags: ['Events'],
  summary: 'Creates a new event with an auto-created group (requires Capitaine role or above)',
  security: [{ BearerAuth: [] }],
  request: {
    body: { required: true, content: json(EventInput) },
  },
  responses: {
    201: { description: 'Event created with its group, creator added as group member' },
    400: failure('Invalid request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    409: failure('Event already exists'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/event/{id}',
  operationId: 'updateEvent',
  tags: ['Events'],
  summary: 'Partially updates an event (requires Capitaine role or above)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: EventId }),
    body: { required: true, content: json(EventPatchInput) },
  },
  responses: {
    204: { description: 'Event updated, no response content' },
    400: failure('Invalid identifier or invalid group'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Event or group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/event/{id}',
  operationId: 'deleteEvent',
  tags: ['Events'],
  summary: 'Deletes an event and its group (requires Capitaine role or above, must be group owner)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: EventId }) },
  responses: {
    204: { description: 'Event and group deleted, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions or not the group owner'),
    404: failure('Event or group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/event/{id}/register',
  operationId: 'registerParticipation',
  tags: ['Events'],
  summary:
    'Registers participation for an event and joins the group if accepting (requires authentication, Visiteurs excluded from match compétitif)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: EventId }),
    body: { required: true, content: json(RegisterParticipationInput) },
  },
  responses: {
    201: { description: 'Participation registered, no response content' },
    400: failure('Invalid identifier or participation state'),
    401: failure('Authentication required or invalid token'),
    403: failure('Visiteur cannot participate in competitive matches'),
    404: failure('Event not found'),
    409: failure('User already registered for this event'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/event/{id}/register',
  operationId: 'updateParticipation',
  tags: ['Events'],
  summary: 'Updates participation for an event (requires authentication)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: EventId }),
    body: { required: true, content: json(RegisterParticipationInput) },
  },
  responses: {
    204: { description: 'Participation updated, no response content' },
    400: failure('Invalid identifier or participation state'),
    401: failure('Authentication required or invalid token'),
    404: failure('Event not found or no existing participation'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/event/{id}/participants',
  operationId: 'listEventParticipants',
  tags: ['Events'],
  summary: 'Lists participants of an event (requires authentication)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: EventId }) },
  responses: {
    200: { description: 'The participants', content: json(z.array(ParticipantListItem)) },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Event not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/group',
  operationId: 'listGroups',
  tags: ['Groups'],
  summary: 'Lists all groups (requires authentication)',
  security: [{ BearerAuth: [] }],
  responses: {
    200: { description: 'The groups', content: json(z.array(GroupDetails)) },
    401: failure('Authentication required or invalid token'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/group/{id}',
  operationId: 'getGroup',
  tags: ['Groups'],
  summary: 'Retrieves a group by its identifier (requires authentication)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: GroupId }) },
  responses: {
    200: { description: 'The group', content: json(GroupDetails) },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/group',
  operationId: 'createGroup',
  tags: ['Groups'],
  summary:
    'Creates a new group (requires Adhérent role or above). The authenticated user becomes the owner.',
  security: [{ BearerAuth: [] }],
  request: {
    body: { required: true, content: json(GroupInput) },
  },
  responses: {
    201: { description: 'Group created, no response content' },
    400: failure('Invalid request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('User or member not found'),
    409: failure('Group already exists'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/group/{id}',
  operationId: 'updateGroup',
  tags: ['Groups'],
  summary: 'Partially updates a group (requires Adhérent role or above, must be owner)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: GroupId }),
    body: { required: true, content: json(GroupPatchInput) },
  },
  responses: {
    204: { description: 'Group updated, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions or not the group owner'),
    404: failure('Group or owner user not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/group/{id}',
  operationId: 'deleteGroup',
  tags: ['Groups'],
  summary: 'Deletes a group (requires Adhérent role or above, must be owner)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: GroupId }) },
  responses: {
    204: { description: 'Group deleted, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions or not the group owner'),
    404: failure('Group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/group/{id}/members',
  operationId: 'listGroupMembers',
  tags: ['Groups'],
  summary: 'Lists the members of a group (requires authentication)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: GroupId }) },
  responses: {
    200: { description: 'The group members', content: json(z.array(UserDetails)) },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/group/{id}/members/{userId}',
  operationId: 'addGroupMember',
  tags: ['Groups'],
  summary: 'Adds a user to a group (requires Adhérent role or above, must be owner)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: GroupId, userId: UserId }) },
  responses: {
    201: { description: 'User added, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions or not the group owner'),
    404: failure('Group or user not found'),
    409: failure('User is already a member of the group'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/group/{id}/members/{userId}',
  operationId: 'removeGroupMember',
  tags: ['Groups'],
  summary: 'Removes a user from a group (requires authentication, owner or self)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: GroupId, userId: UserId }) },
  responses: {
    204: { description: 'User removed, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not the group owner and not removing self'),
    404: failure('Group, user, or membership not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

// ---------- Messages ----------

registry.registerPath({
  method: 'get',
  path: '/group/{groupId}/messages',
  operationId: 'listGroupMessages',
  tags: ['Messages'],
  summary: 'Lists all messages in a group (requires authentication + group membership)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ groupId: GroupId }) },
  responses: {
    200: { description: 'The messages', content: json(z.array(MessageDetails)) },
    400: failure('Invalid group identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not a member of the group'),
    404: failure('Group not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/group/{groupId}/messages/{id}',
  operationId: 'getGroupMessage',
  tags: ['Messages'],
  summary: 'Retrieves a message by its identifier (requires authentication + group membership)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ groupId: GroupId, id: MessageId }) },
  responses: {
    200: { description: 'The message', content: json(MessageDetails) },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not a member of the group'),
    404: failure('Group or message not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/group/{groupId}/messages',
  operationId: 'createGroupMessage',
  tags: ['Messages'],
  summary: 'Creates a new message in the group (requires authentication + group membership)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ groupId: GroupId }),
    body: { required: true, content: json(MessageInput) },
  },
  responses: {
    201: { description: 'Message created, no response content' },
    400: failure('Invalid request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not a member of the group'),
    404: failure('Group not found'),
    409: failure('Duplicate message'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/group/{groupId}/messages/{id}',
  operationId: 'updateGroupMessage',
  tags: ['Messages'],
  summary: 'Updates a message (requires authentication + group membership, must be author)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ groupId: GroupId, id: MessageId }),
    body: { required: true, content: json(MessageInput) },
  },
  responses: {
    204: { description: 'Message updated, no response content' },
    400: failure('Invalid identifier or request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not a member of the group or not the message author'),
    404: failure('Group or message not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/group/{groupId}/messages/{id}',
  operationId: 'deleteGroupMessage',
  tags: ['Messages'],
  summary:
    'Deletes a message (requires authentication + group membership, must be author, group owner, or admin)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ groupId: GroupId, id: MessageId }) },
  responses: {
    204: { description: 'Message deleted, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Not a member of the group, or not the message author/group owner/admin'),
    404: failure('Group or message not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

// ---------- Event Groups (sous-groupes d'événement) ----------

registry.registerPath({
  method: 'get',
  path: '/event/{eventId}/group',
  operationId: 'listEventGroups',
  tags: ['Event Groups'],
  summary: "Liste les sous-groupes d'un évènement (authentification + membre de l'évènement)",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId }) },
  responses: {
    200: { description: 'Les sous-groupes', content: json(z.array(GroupDetails)) },
    400: failure("Identifiant d'évènement invalide"),
    401: failure('Authentification requise ou token invalide'),
    403: failure("Vous n'appartenez pas à ce groupe"),
    404: failure('Évènement introuvable'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/event/{eventId}/group/{id}',
  operationId: 'getEventGroup',
  tags: ['Event Groups'],
  summary: "Récupère un sous-groupe d'un évènement par son identifiant",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId, id: GroupId }) },
  responses: {
    200: { description: 'Le sous-groupe', content: json(GroupDetails) },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure("Vous n'appartenez pas à ce groupe"),
    404: failure('Évènement ou sous-groupe introuvable'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/event/{eventId}/group',
  operationId: 'createEventGroup',
  tags: ['Event Groups'],
  summary: 'Crée un sous-groupe dans un évènement (Adhérent ou supérieur)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ eventId: EventId }),
    body: { required: true, content: json(EventGroupInput) },
  },
  responses: {
    201: { description: 'Sous-groupe créé' },
    400: failure('Requête invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure("Permissions insuffisantes ou membre non présent dans l'évènement"),
    404: failure('Utilisateur ou membre introuvable'),
    409: failure('Ce groupe existe déjà'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/event/{eventId}/group/{id}',
  operationId: 'updateEventGroup',
  tags: ['Event Groups'],
  summary: 'Modifie partiellement un sous-groupe (Adhérent ou supérieur, propriétaire uniquement)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ eventId: EventId, id: GroupId }),
    body: { required: true, content: json(GroupPatchInput) },
  },
  responses: {
    204: { description: 'Sous-groupe modifié, sans contenu de réponse' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Permissions insuffisantes ou non propriétaire du groupe'),
    404: failure('Groupe ou utilisateur introuvable'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/event/{eventId}/group/{id}',
  operationId: 'deleteEventGroup',
  tags: ['Event Groups'],
  summary:
    "Supprime un sous-groupe d'un évènement (Adhérent ou supérieur, propriétaire uniquement)",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId, id: GroupId }) },
  responses: {
    204: { description: 'Sous-groupe supprimé, sans contenu de réponse' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Permissions insuffisantes ou non propriétaire du groupe'),
    404: failure("Groupe introuvable ou n'appartient pas à cet évènement"),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/event/{eventId}/group/{id}/members',
  operationId: 'listEventGroupMembers',
  tags: ['Event Groups'],
  summary: "Liste les membres d'un sous-groupe d'un évènement",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId, id: GroupId }) },
  responses: {
    200: { description: 'Les membres du sous-groupe', content: json(z.array(UserDetails)) },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure("Vous n'appartenez pas à ce groupe"),
    404: failure('Groupe introuvable'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/event/{eventId}/group/{id}/members/{userId}',
  operationId: 'addEventGroupMember',
  tags: ['Event Groups'],
  summary:
    "Ajoute un utilisateur à un sous-groupe (Adhérent ou supérieur, propriétaire uniquement). L'utilisateur doit appartenir à l'évènement.",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId, id: GroupId, userId: UserId }) },
  responses: {
    201: { description: 'Utilisateur ajouté' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure(
      "Permissions insuffisantes, non propriétaire, ou utilisateur non membre de l'évènement",
    ),
    404: failure('Groupe ou utilisateur introuvable'),
    409: failure('Cet utilisateur est déjà dans ce groupe'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/event/{eventId}/group/{id}/members/{userId}',
  operationId: 'removeEventGroupMember',
  tags: ['Event Groups'],
  summary: "Retire un utilisateur d'un sous-groupe (propriétaire ou soi-même)",
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ eventId: EventId, id: GroupId, userId: UserId }) },
  responses: {
    204: { description: 'Utilisateur retiré, sans contenu de réponse' },
    400: failure('Identifiant invalide'),
    401: failure('Authentification requise ou token invalide'),
    403: failure('Non propriétaire du groupe et ne se retire pas soi-même'),
    404: failure('Groupe, utilisateur ou appartenance introuvable'),
    429: failure('Trop de requêtes'),
    500: failure('Erreur interne du serveur'),
  },
});

// ---------- Publications ----------

registry.registerPath({
  method: 'get',
  path: '/publication',
  operationId: 'listPublications',
  tags: ['Publications'],
  summary: 'Lists all publications',
  responses: {
    200: { description: 'The publications', content: json(z.array(PublicationDetails)) },
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/publication/{id}',
  operationId: 'getPublication',
  tags: ['Publications'],
  summary: 'Retrieves a publication by its identifier',
  request: { params: z.object({ id: PublicationId }) },
  responses: {
    200: { description: 'The publication', content: json(PublicationDetails) },
    400: failure('Invalid identifier'),
    404: failure('Publication not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/publication',
  operationId: 'createPublication',
  tags: ['Publications'],
  summary: 'Creates a new publication (requires Entraineur role or above)',
  security: [{ BearerAuth: [] }],
  request: {
    body: { required: true, content: json(PublicationInput) },
  },
  responses: {
    201: { description: 'Publication created, no response content' },
    400: failure('Invalid request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Association not found'),
    409: failure('Duplicate publication'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/publication/{id}',
  operationId: 'updatePublication',
  tags: ['Publications'],
  summary: 'Partially updates a publication (requires Entraineur role or above)',
  security: [{ BearerAuth: [] }],
  request: {
    params: z.object({ id: PublicationId }),
    body: { required: true, content: json(PublicationPatchInput) },
  },
  responses: {
    204: { description: 'Publication updated, no response content' },
    400: failure('Invalid identifier or request body'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Publication not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/publication/{id}',
  operationId: 'deletePublication',
  tags: ['Publications'],
  summary: 'Deletes a publication (requires Entraineur role or above)',
  security: [{ BearerAuth: [] }],
  request: { params: z.object({ id: PublicationId }) },
  responses: {
    204: { description: 'Publication deleted, no response content' },
    400: failure('Invalid identifier'),
    401: failure('Authentication required or invalid token'),
    403: failure('Insufficient permissions'),
    404: failure('Publication not found'),
    429: failure('Too many requests'),
    500: failure('Internal server error'),
  },
});

// ---------- Génération de la spec ----------
function buildSpec() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.3',
    info: { title: 'Rekor API', version },
    servers: [{ url: '/api', description: 'API via le reverse proxy' }],
  });
}

module.exports = { z, registry, buildSpec };
