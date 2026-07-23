import { test as setup } from '@playwright/test';
import LoginPage from '../Page/login.js';
import { readYopmailOtp } from '../Page/otp.js';

const SESSION_FILE = 'auth/seeker.json';

setup('authenticate seeker', async ({ page, context }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto('/login');
  await loginPage.fillEmail(process.env.SEEKER_EMAIL);
  await loginPage.fillPassword(process.env.SEEKER_PASSWORD);
  await loginPage.clickLogin();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 30000 });

  // seeker login may require an email OTP (skipped on remembered devices)
  if (page.url().includes('/verify-otp')) {
    const code = await readYopmailOtp(context, process.env.SEEKER_INBOX);
    for (let i = 0; i < 6; i++) {
      await page.getByRole('textbox', { name: `OTP Input ${i + 1}` }).fill(code[i]);
    }
    await page.getByRole('button', { name: 'Verify Email' }).click();
    await page.waitForURL((url) => !url.pathname.includes('/verify-otp'), { timeout: 30000 });
  }

  // seeker landmark
  await page.getByRole('link', { name: 'My Work' }).waitFor();
  await context.storageState({ path: SESSION_FILE });
});
