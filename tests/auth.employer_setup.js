import { test as setup } from '@playwright/test';
import LoginPage from '../Page/login.js';

const SESSION_FILE = 'auth/employer.json';

setup('authenticate employer', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto('/login');
  await loginPage.fillEmail(process.env.EMAIL);
  await loginPage.fillPassword(process.env.PASSWORD);
  await loginPage.clickLogin();
  await page.waitForURL((url) => !url.pathname.includes('/login'));
  // employer landmark
  await page.getByRole('link', { name: 'My Jobs' }).waitFor();
  await page.context().storageState({ path: SESSION_FILE });
});