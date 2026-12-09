import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';

test('la connexion affiche une erreur lorsque le backend répond en erreur', async ({
  page,
  arrange,
}) => {
  const credentials = {
    associationName: 'Gières Volley-Ball',
    email: `playwright-${randomUUID()}@example.com`,
    password: 'motdepasse-invalide',
  };

  // La connexion utilise le vrai backend en mode real ; la liste ne dépend pas de sa base.
  await page.route('**/api/association', (route) =>
    route.fulfill({
      status: 200,
      json: [{ _id: '1', name: credentials.associationName, address: 'Gières' }],
    }),
  );

  await arrange({
    mock: (p) =>
      p.route('**/api/auth/login', (route) =>
        route.fulfill({ status: 401, json: { message: 'Identifiants invalides' } }),
      ),
  });

  await page.goto('/connexion');
  await expect(
    page.locator('#associationName option', { hasText: credentials.associationName }),
  ).toHaveCount(1);
  await page.locator('#associationName').selectOption({ label: credentials.associationName });
  await page.locator('#email').fill(credentials.email);
  await page.locator('#password').fill(credentials.password);

  const responsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/auth/login' &&
      response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const response = await responsePromise;

  expect(response.request().postDataJSON()).toEqual(credentials);
  expect(response.ok()).toBe(false);
  // Le vrai back lancé sans base de données répond 503 ; avec une base, 401 pour ces identifiants.
  const expectedMessage =
    response.status() === 401
      ? 'E-mail ou mot de passe incorrect.'
      : 'Impossible de se connecter au serveur. Veuillez réessayer.';
  expect([401, 404, 429, 500, 503]).toContain(response.status());
  await expect(page.getByRole('alert')).toHaveText(
    response.status() === 404
      ? 'Cette association n’est plus disponible. Veuillez réessayer.'
      : response.status() === 429
        ? 'Trop de tentatives de connexion. Veuillez réessayer plus tard.'
        : expectedMessage,
  );
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('link', { name: 'Mon compte' })).toHaveCount(0);
});
