import { test } from '@playwright/test';
import path from 'path';
import LoginPage from '../../Page/login.js';
import TaskPage from '../../Page/taskPage.js';

// Run in a clean, unauthenticated context: the app keeps its auth token in memory
// only, so we must UI-login here to populate it. A stored storageState cookie would
// just redirect /login -> dashboard without that token.
test.use({ storageState: { cookies: [], origins: [] } });

test('create a task',{tag:'@restricted'}, async ({ page }) => {
  // Long flow: UI login + tutorial + AI description generation + 4 wizard steps.
  test.setTimeout(120_000);

  // CloudColleague keeps its auth token in memory only — storageState can't
  // restore it, so log in via the UI in this context.
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.fillEmail(process.env.EMAIL);
  await loginPage.fillPassword(process.env.PASSWORD);
  await loginPage.clickLogin();
  await page.waitForURL((url) => !url.pathname.includes('/login'));

  const taskPage = new TaskPage(page);
  await taskPage.skipTutorial();
  await taskPage.startCreateTask();

  // Step 1 — Details
  await taskPage.fillTaskDetails({
    title: process.env.TASK_TITLE,
    category: process.env.TASK_CATEGORY,
    subCategory: process.env.TASK_SUBCATEGORY,
  });
  await taskPage.generateDescriptionWithAI();
  await taskPage.nextStep();

  // Step 2 — Skills & Work Location
  await taskPage.setWorkType(process.env.TASK_WORK_TYPE);
  await taskPage.setLocation({ query: process.env.TASK_LOCATION_QUERY });
  await taskPage.selectSkill(process.env.TASK_SKILL);
  await taskPage.uploadFile(path.resolve(__dirname, '../../fixtures/sample.png'));
  await taskPage.nextStep();

  // Step 3 — Budget, Time, Visibility, Invite
  await taskPage.setBudgetType(process.env.TASK_BUDGET_TYPE);
  await taskPage.fillBudget(process.env.TASK_BUDGET);
  await taskPage.fillTimeForCompletion(
    process.env.TASK_TIME,
    process.env.TASK_TIME_UNIT
  );
  await taskPage.setVisibility(process.env.TASK_VISIBILITY);
  await taskPage.inviteCandidate(process.env.TASK_INVITE_USER);
  await taskPage.nextStep();

  // Step 4 — Review & Post
  await taskPage.postTask();
});
