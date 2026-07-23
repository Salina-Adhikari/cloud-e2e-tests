// Page Object for the seeker job-search + apply flow.
// Prereqs (see memory cloudcolleague-seeker-apply-chain): the job must be
// Active (admin-approved) and the seeker account Verified, else Apply shows a
// "Verify Your Account to Apply" gate instead of the form.
export default class ApplyJobPage {
  constructor(page) {
    this.page = page;
  }

  async gotoJobs() {
    await this.page.goto('/jobs');
  }

  async searchJob(title) {
    const search = this.page.getByPlaceholder('Search');
    await search.fill(title);
    await this.page.getByRole('button', { name: 'Search' }).click();
  }

  // Open an UNAPPLIED matching job and go to its apply form. The search shows a
  // result list (left) + a detail pane (right) whose button is "Apply for job"
  // (unapplied) or a disabled "Applied". If the auto-selected job is already
  // applied, click through the result cards until an applyable one is found.
  async openAndApply(title) {
    const applyBtn = this.page.getByRole('button', { name: 'Apply for job' });

    if (!(await applyBtn.first().isVisible({ timeout: 5000 }).catch(() => false))) {
      const cards = this.page.locator('main [class*="cursor-pointer"]').filter({ hasText: title });
      const count = await cards.count();
      for (let i = 0; i < count; i++) {
        await cards.nth(i).click();
        if (await applyBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) break;
      }
    }

    await applyBtn.first().waitFor({ state: 'visible', timeout: 10000 });
    await applyBtn.first().click();
    await this.page.waitForURL(/apply-job/);
    await this.page.getByRole('button', { name: 'Upload Resume' }).waitFor({ state: 'visible' });
  }

  // This apply page auto-spawns file choosers, which races the per-click
  // waitForEvent flow. Register a persistent handler that feeds the given file to
  // ANY chooser that opens — robust for resume, cover letter, and stray auto-choosers.
  // Call once after reaching the apply form, before clicking upload buttons.
  armUploads(filePath) {
    this.page.on('filechooser', (fc) => fc.setFiles(filePath).catch(() => {}));
  }

  // The app only registers uploads via the button -> native file chooser flow
  // (setInputFiles on the hidden input is ignored). The armed handler sets the
  // file; wait for its name to render (upload is async) before the next action.
  async #upload(buttonName, filePath) {
    await this.page.getByRole('button', { name: buttonName }).click();
    const fileName = filePath.split(/[\\/]/).pop();
    await this.page.getByText(fileName).first().waitFor({ state: 'visible', timeout: 20000 });
  }

  async uploadResume(filePath) {
    await this.#upload('Upload Resume', filePath);
  }

  async uploadCoverLetter(filePath) {
    await this.#upload('Upload Cover Letter', filePath);
  }

  // The Reference Person section isn't on every job's apply form — fill it only
  // when present (keyed off the First Name field), otherwise skip it.
  async fillReference({ firstName, lastName, email, mobile, designation }) {
    const firstNameField = this.page.getByRole('textbox', { name: 'First Name' });
    if (!(await firstNameField.isVisible({ timeout: 3000 }).catch(() => false))) {
      return; // no reference section on this job
    }
    await firstNameField.fill(firstName);
    await this.page.getByRole('textbox', { name: 'Last Name' }).fill(lastName);
    await this.page.getByRole('textbox', { name: 'Email' }).fill(email);
    // Mobile is an intl-tel input (type=tel, no title) — needs real keystrokes so
    // the component validates/formats; .fill leaves it "Invalid Mobile Number".
    const mob = this.page.locator('input[type="tel"]').first();
    await mob.click();
    await mob.pressSequentially(mobile, { delay: 60 });
    await this.page.getByRole('textbox', { name: 'Designation' }).fill(designation);
  }

  // Screening questions aren't on every job — answer only when present.
  async answerQuestion(answer, index = 0) {
    const field = this.page.getByPlaceholder('Enter your answer...').nth(index);
    if (await field.isVisible({ timeout: 3000 }).catch(() => false)) {
      await field.fill(answer);
    }
  }

  async submit() {
    await this.page.getByRole('button', { name: 'Submit' }).click();
  }
}
