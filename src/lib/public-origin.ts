/** The address patients and doctors should be sent to: the public domain when configured, else this page's origin. */
export function publicOrigin() {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  return fixed ? fixed.replace(/\/$/, "") : window.location.origin;
}
