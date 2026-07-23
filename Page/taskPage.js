// Page Object for the create-task wizard (/employer/create-task).
//
// Locators harvested live from the staging DOM. This app exposes NO
// data-testid / aria-label, and AntD <Select> inner inputs use id="rc_select_N"
// where N is regenerated on every render — so those ids are never used here.
// Strategy (strongest first): getByRole + accessible name -> the dev-set `title`
// attribute on the .ant-select wrapper -> field-label-scoped text.
export default class TaskPage {
  constructor(page) {
    this.page = page;
  }

  // ---------------------------------------------------------------- helpers

  // AntD <Select> whose wrapper carries a stable `title` attr.
  #selectByTitle(title) {
    return this.page.locator(`div.ant-select[title="${title}"]`);
  }

  // Pick an open-dropdown option by its exact title attr
  // (options render as div.ant-select-item-option, not role=option).
  async #chooseOption(name) {
    await this.page.locator(`.ant-select-item-option[title="${name}"]`).click();
  }

  // ---------------------------------------------------------------- entry

  // Start the flow from the header: Create button -> "Task" menu item.
  // Must be reached via UI (a page.goto reload drops the in-memory auth token).
  async startCreateTask() {
    const create = this.page.getByRole('button', { name: 'Create' });
    const taskItem = this.page.getByRole('menuitem', { name: 'Task', exact: true });
    await create.click();
    // menu open can race — if the item didn't appear, click Create again
    if (!(await taskItem.isVisible({ timeout: 3000 }).catch(() => false))) {
      await create.click();
    }
    await taskItem.click();
    await this.page.waitForURL(/create-task/, { timeout: 15000 });
  }

  async skipTutorial() {
    // Tutorial dialog renders a moment after the dashboard loads — wait for it,
    // then dismiss. If it never appears, move on.
    const skip = this.page.getByRole('button', { name: 'Skip Tutorial' });
    try {
      await skip.waitFor({ state: 'visible', timeout: 10000 });
      await skip.click();
      await skip.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // no tutorial this session
    }
  }

  // ---------------------------------------------------------------- step 1: details

  async fillTaskDetails({ title, category, subCategory }) {
    await this.page.getByRole('textbox', { name: 'Task Title' }).fill(title);

    await this.#selectByTitle('Category').click();
    await this.#chooseOption(category);

    await this.#selectByTitle('Sub-category').click();
    await this.#chooseOption(subCategory);
  }

  // Empty description shows "Generate with AI"; once text exists it becomes "Rewrite with AI".
  async generateDescriptionWithAI() {
    await this.page.getByRole('button', { name: /(Generate|Rewrite) with AI/i }).click();
    // wait for AI to populate the editor (button flips to "Rewrite with AI")
    await this.page
      .getByRole('button', { name: /Rewrite with AI/i })
      .waitFor({ state: 'visible', timeout: 30000 })
      .catch(() => {});
  }

  // ---------------------------------------------------------------- step 2: skills & location

  async setWorkType(workType) {
    // 'On-Site' | 'Remote'
    await this.page.getByRole('radio', { name: workType }).check();
  }

  async setLocation({ query }) {
    // Location is a live places typeahead — results render as role=option in a
    // listbox (NOT .ant-select-item-option). On step 2 the only titled select is
    // Skills, so Location is the untitled one. Pick the first suggestion.
    const loc = this.page.locator('.ant-select:not([title])').first();
    await loc.click(); // focuses the search input
    // Real keystrokes reliably trigger the debounced remote place search
    // (fill sometimes doesn't). Then select the highlighted match via Enter —
    // the suggestions are a virtual list with off-screen nodes that resist clicks.
    await this.page.keyboard.type(query, { delay: 80 });
    await this.page.getByRole('option').first().waitFor({ state: 'attached', timeout: 20000 });
    await this.page.keyboard.press('Enter');
  }

  async selectSkill(skill) {
    await this.#selectByTitle('Skills').click();
    await this.#chooseOption(skill);
  }

  async uploadFile(filePath) {
    const chooserPromise = this.page.waitForEvent('filechooser');
    await this.page.getByRole('button', { name: 'Upload' }).click();
    const chooser = await chooserPromise;
    await chooser.setFiles(filePath);
  }

  // ---------------------------------------------------------------- step 3: budget, time, visibility, invite

  async setBudgetType(type) {
    // 'Fixed Price' | 'Hourly Price' — best-effort: this control isn't always a
    // radio (varies by task state); skip if it isn't present.
    if (!type) return;
    const radio = this.page.getByRole('radio', { name: type });
    if (await radio.isVisible({ timeout: 3000 }).catch(() => false)) {
      await radio.check();
    }
  }

  async fillBudget(amount) {
    await this.page.getByRole('spinbutton', { name: 'Budget' }).fill(String(amount));
  }

  async fillTimeForCompletion(value, unit) {
    await this.page
      .getByRole('spinbutton', { name: 'Time for completion' })
      .fill(String(value));
    if (unit) {
      // unit control shows the current unit (default "days"); menu: days/hours/weeks
      await this.page.getByRole('button', { name: 'days' }).click();
      await this.page.getByRole('menuitem', { name: unit, exact: true }).click();
    }
  }

  async setVisibility(visibility) {
    // 'Public' | 'Public + Invited Candidates' | 'Invited Candidates Only'
    await this.page.getByRole('radio', { name: visibility }).check();
  }

  // Search a candidate by name and click their "Invite" button.
  async inviteCandidate(name) {
    const search = this.page.getByPlaceholder(
      'Search candidates by name, skill, role, or location'
    );
    await search.click();
    await search.fill(name);
    const row = this.page
      .locator('div')
      .filter({ hasText: name })
      .filter({ has: this.page.getByRole('button', { name: 'Invite' }) })
      .last();
    await row.getByRole('button', { name: 'Invite' }).click();
  }

  async removeCandidate() {
    await this.page.getByRole('button', { name: 'Remove' }).first().click();
  }

  // ---------------------------------------------------------------- step 4: review

  async postTask() {
    await this.page.getByRole('button', { name: 'Post Task' }).click();
  }

  async saveAsDraft() {
    await this.page.getByText('Save as Draft').click();
  }

  // ---------------------------------------------------------------- navigation

  async nextStep() {
    await this.page.getByRole('button', { name: 'Next Step' }).click();
  }

  async back() {
    await this.page.getByRole('button', { name: 'Back' }).click();
  }
}
