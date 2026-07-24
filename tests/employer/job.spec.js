import { test } from '@playwright/test';
import LoginPage from '../../Page/login.js';
import JobPage from '../../Page/jobPage.js';
import AdminPage from '../../Page/adminPage.js';

// App token is in-memory only (storageState can't restore it), so UI-login here.
// After posting, switches to the admin portal and approves the job so it goes
// Active — approveJob only acts if the post is still Pending.
test('create a job and approve it',{tag:'@restricted'},async ({ page }) => {
  test.setTimeout(150_000);

  const jobTitle = process.env.JOB_TITLE;

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.fillEmail(process.env.EMAIL);
  await loginPage.fillPassword(process.env.PASSWORD);
  await loginPage.clickLogin();
  await page.waitForURL((url) => !url.pathname.includes('/login'));

  const jobPage = new JobPage(page);
  await jobPage.goto('/employer/dashboard');
  await jobPage.skipTutorial();
  await jobPage.startCreate();

  await jobPage.fillJobDetails({
    title: jobTitle,
    category: process.env.JOB_CATEGORY,
    subCategory: process.env.JOB_SUBCATEGORY,
    jobType: process.env.JOB_TYPE,
    location: {
      query: process.env.JOB_LOCATION_QUERY,
      title: process.env.JOB_LOCATION_TITLE,
    },
  });
  await jobPage.nextStep();

  await jobPage.selectSkills(process.env.JOB_SKILL);
  await jobPage.generateDescriptionWithAI();
  await jobPage.nextStep();

  await jobPage.fillSalary({
    rate: process.env.JOB_RATE,
    salary: process.env.JOB_SALARY,
  });
  await jobPage.nextStep();

  await jobPage.fillScreeningQuestion(process.env.JOB_SCREENING_QUESTION);
  await jobPage.nextStep();

  await jobPage.gotoMyJobs();

  // Approve the freshly-created job via the admin portal (separate login/creds).
  const admin = new AdminPage(page);
  await admin.approveJob({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    title: jobTitle,
  });
});
