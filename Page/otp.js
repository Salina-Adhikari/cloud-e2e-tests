// Read the latest 6-digit OTP for a yopmail inbox (e.g. fae@yopmail.com -> inbox "fae").
// yopmail renders the open email inside the #ifmail iframe. Polls until a code appears.
export async function readYopmailOtp(context, inbox, { attempts = 12, intervalMs = 2500 } = {}) {
  const p = await context.newPage();
  try {
    for (let i = 0; i < attempts; i++) {
      await p.goto(`https://yopmail.com/?${inbox}`);
      const body = await p
        .frameLocator('#ifmail')
        .locator('body')
        .innerText()
        .catch(() => '');
      const m = body.match(/\b(\d{6})\b/);
      if (m) return m[1];
      await p.waitForTimeout(intervalMs);
    }
    throw new Error(`No OTP found in yopmail inbox "${inbox}"`);
  } finally {
    await p.close();
  }
}
