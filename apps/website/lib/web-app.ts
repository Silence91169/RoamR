const configuredUrl = process.env.ROAMR_WEB_APP_URL?.trim();

function webAppUrl(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export const WEB_APP_URL = webAppUrl(configuredUrl);
