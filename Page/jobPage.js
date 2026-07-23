export default class JobPage {
  constructor(page) {
    this.page = page;
  }

  async goto(path = '/') {
    await this.page.goto(path);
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

  async startCreate() {
    await this.page.getByRole('button', { name: 'Create' }).click();
    const jobOption = this.page.getByText('Free for 13 months');
    await jobOption.waitFor({ state: 'visible' });
    await jobOption.click();
  }

  // AntD <Select> whose #rc_select_N id is regenerated every render — target by the
  // dev-set stable `title` attribute on the .ant-select wrapper instead.
  #selectByTitle(title) {
    return this.page.locator(`div.ant-select[title="${title}"]`);
  }

  // Pick an open dropdown option by its exact `title` attr (options are div.ant-select-item-option, not role=option).
  async #chooseOption(name) {
    await this.page.locator(`.ant-select-item-option[title="${name}"]`).click();
  }

  async fillJobDetails({ title, category, subCategory, jobType, location }) {
    await this.page.getByRole('textbox', { name: 'Job Title' }).fill(title);

    await this.#selectByTitle('Category').click();
    await this.#chooseOption(category);

    await this.#selectByTitle('Sub-category').click();
    await this.#chooseOption(subCategory);

    await this.#selectByTitle('Job Type').click();
    await this.#chooseOption(jobType);

    await this.page.getByRole('radio', { name: 'On-site' }).check();

    // Location select has no title attr — scope by its unique placeholder text.
    const loc = this.page.locator('.ant-select').filter({ hasText: 'Location' });
    await loc.click();
    await loc.locator('input').fill(location.query);
    await this.#chooseOption(location.title);
  }

  async selectSkills(skill) {
    await this.page.locator('.ant-select-selection-overflow').click();
    await this.page.getByText(skill).click();
  }

  async generateDescriptionWithAI() {
    await this.page
      .locator('div')
      .filter({ hasText: '2/5 DescriptionCreate a Job' })
      .nth(4)
      .click();
    await this.page.getByRole('button', { name: 'Generate with AI' }).click();
  }

  async fillSalary({ rate, salary }) {
    await this.page.locator('#rc_select_5').click();
    await this.page.getByTitle(rate).click();
    await this.page.getByRole('radio', { name: 'Inclusive' }).check();
    await this.page.getByRole('radio', { name: 'Fixed' }).check();
    await this.page.getByRole('textbox', { name: 'Enter Salary' }).fill(salary);
  }

  async fillScreeningQuestion(question) {
    await this.page.getByRole('switch').first().click();
    await this.page
      .getByRole('textbox', { name: 'E.g: Are you willing to' })
      .fill(question);
  }

  async nextStep() {
    await this.page.getByRole('button', { name: 'Next Step' }).click();
  }

  async gotoMyJobs() {
    await this.page.goto('/employer/my-jobs');
  }
}
