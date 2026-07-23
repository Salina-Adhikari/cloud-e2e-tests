// Page Object for the admin portal (wadmin.staging.cloudcolleague.com).
// Used to approve a Pending job post so it becomes visible to seekers.
export default class AdminPage {
  constructor(page) {
    this.page = page;
  }

  async login(email, password) {
    await this.page.goto('https://wadmin.staging.cloudcolleague.com/login');
    await this.page.locator('input[title="Email"]').fill(email);
    await this.page.locator('input[title="Password"]').fill(password);
    await this.page.getByRole('button', { name: 'Login' }).click();
    await this.page.waitForURL((url) => !url.pathname.includes('/login'));
  }

  async openJobPosts() {
    await this.page.getByText('Job Posts', { exact: true }).click();
    await this.page.waitForURL(/job-posts/);
  }

  async searchJob(title) {
    const search = this.page.getByPlaceholder('Search');
    await search.fill(title);
    await this.page.getByRole('button', { name: 'Search' }).click();
  }

  // Open the first result row that matches the title AND is Pending.
  // Returns true if a Pending row was opened, false if none (already approved/absent).
  async openPendingJob(title) {
    const row = this.page
      .locator('table tbody tr')
      .filter({ hasText: title })
      .filter({ hasText: 'Pending' })
      .first();
    if (!(await row.count())) return false;
    await row.click();
    await this.page.waitForURL(/job-posts\/\d+/);
    return true;
  }

  // Approve the currently open job. Only acts if the Approve button is present
  // (i.e. the job is still Pending).
  async approve() {
    const approve = this.page.getByRole('button', { name: 'Approve' });
    if (await approve.isVisible({ timeout: 5000 }).catch(() => false)) {
      await approve.click();
      // Approve/Decline disappear once approved
      await approve.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
      return true;
    }
    return false;
  }

  // Full flow: log in, find the Pending job by title, approve it.
  // No-op (returns false) if the job isn't Pending.
  async approveJob({ email, password, title }) {
    await this.login(email, password);
    await this.openJobPosts();
    await this.searchJob(title);
    if (!(await this.openPendingJob(title))) return false;
    return this.approve();
  }
}
