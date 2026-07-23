import { test, expect } from '@playwright/test';
import path from 'path';
import LoginPage from '../../Page/login.js';
import ApplyJobPage from '../../Page/applyJobPage.js';
import { readYopmailOtp } from '../../Page/otp.js';

// App token is in-memory only (storageState can't restore it), so UI-login here.
// Prereq: target job is Active (admin-approved) and this seeker is Verified —
// see memory cloudcolleague-seeker-apply-chain.
test('seeker applies to a job', async ({ page, context }) => {
  test.setTimeout(150_000);

  const login = new LoginPage(page);
  await login.goto();
  await login.fillEmail(process.env.SEEKER_EMAIL);
  await login.fillPassword(process.env.SEEKER_PASSWORD);
  await login.clickLogin();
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

  const apply = new ApplyJobPage(page);
  await apply.gotoJobs();
  await apply.searchJob(process.env.APPLY_JOB_TITLE);
  await apply.openAndApply(process.env.APPLY_JOB_TITLE);

  const resume = path.resolve(__dirname, '../../fixtures/THREE.pdf');
  apply.armUploads(resume); // feed this file to any file chooser this page opens
  await apply.uploadResume(resume);
  await apply.uploadCoverLetter(resume);
  // uploads process + re-render async — let them settle before filling text,
  // otherwise the re-render wipes the reference fields.
  await page.waitForTimeout(3000);
  await apply.fillReference({
    firstName: process.env.APPLY_REF_FIRST,
    lastName: process.env.APPLY_REF_LAST,
    email: process.env.APPLY_REF_EMAIL,
    mobile: process.env.APPLY_REF_MOBILE,
    designation: process.env.APPLY_REF_DESIGNATION,
  });
  await apply.answerQuestion(process.env.APPLY_ANSWER);
  await apply.submit();

  

  
  // verify the application was actually recorded: the button flips to a disabled
  // "Applied" state (the "Applied Successfully" toast is transient).
  await expect(page.getByRole('button', { name: 'Applied', exact: true })).toBeVisible({
    timeout: 15000,
  });
});
