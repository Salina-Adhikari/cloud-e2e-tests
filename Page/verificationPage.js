// Page Object for the seeker account-verification flow (/verification).
// Applying to a job requires a VERIFIED account. Verification = upload an ID
// document image + a police-clearance image, then Send. After Send the
// verification is Pending and (like job posts) requires admin approval.
export default class VerificationPage {
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/verification');
  }

  // Upload the Nth "Upload an Image" slot (0 = ID, 1 = Police clearance).
  async #uploadSlot(index, filePath) {
    const chooserPromise = this.page.waitForEvent('filechooser');
    await this.page
      .getByRole('button', { name: 'Upload an Image' })
      .nth(index)
      .click();
    const chooser = await chooserPromise;
    await chooser.setFiles(filePath);
  }

  async uploadIdDocument(filePath) {
    await this.#uploadSlot(0, filePath);
  }

  async uploadPoliceDocument(filePath) {
    await this.#uploadSlot(1, filePath);
  }

  async send() {
    await this.page.getByRole('button', { name: 'Send' }).click();
  }

  // Full submit: both documents + Send. Leaves the account Pending verification.
  async submit({ idDoc, policeDoc }) {
    await this.goto();
    await this.uploadIdDocument(idDoc);
    await this.uploadPoliceDocument(policeDoc);
    await this.send();
  }
}
