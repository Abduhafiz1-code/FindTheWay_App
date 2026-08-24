// Uchala loyihaning manzillari bir joyda.
// .env faylga o'zgartirib yozsangiz bo'ladi:
//   VITE_DESKTOP_URL=http://localhost:5173
//   VITE_BIZNES_URL=http://localhost:5174
export const DESKTOP_URL =
  import.meta.env.VITE_DESKTOP_URL ||
  "https://find-the-way-desktop.vercel.app/";
export const BIZNES_URL =
  import.meta.env.VITE_BIZNES_URL || "https://find-the-way-biznes.vercel.app/";

const PENDING_ROLE_KEY = "ftw-pending-role";

function go(base, path = "/") {
  window.location.href = base.replace(/\/$/, "") + path;
}

export function goToDesktop(path = "/") {
  go(DESKTOP_URL, path);
}

export function goToBiznes(path = "/") {
  go(BIZNES_URL, path);
}

export async function bridgeSession(target, session) {
  if (!session?.access_token || !session?.refresh_token) return false;
  const hash = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  window.location.href = `${target.replace(/\/$/, "")}/auth-bridge#${hash}`;
  return true;
}

export function readPendingRole() {
  try {
    return localStorage.getItem(PENDING_ROLE_KEY);
  } catch {
    return null;
  }
}

export function clearPendingRole() {
  try {
    localStorage.removeItem(PENDING_ROLE_KEY);
  } catch {
    /* e'tiborsiz */
  }
}
