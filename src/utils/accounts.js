// === [ACCOUNTS BLOCK 1: ACCOUNT LIST AND PASSWORDS] START ===
export const ACCOUNTS = [
  {
    id: "admin",
    role: "admin",
    defaultName: "Admin",
    password: "michaelnoadhd",
  },
  {
    id: "maker1",
    role: "maker",
    defaultName: "Guest Maker 1",
    password: "kirbyhost1",
    avatarColor: "#5865f2",
  },
  {
    id: "maker2",
    role: "maker",
    defaultName: "Guest Maker 2",
    password: "kirbyhost2",
    avatarColor: "#3ba55c",
  },
  {
    id: "maker3",
    role: "maker",
    defaultName: "Guest Maker 3",
    password: "kirbyhost3",
    avatarColor: "#eb459e",
  },
];

export const GUEST_MAKERS = ACCOUNTS.filter((acc) => acc.role === "maker");

const SESSION_KEY = "outing_host_session_v1";
// === [ACCOUNTS BLOCK 1: ACCOUNT LIST AND PASSWORDS] END ===

// === [ACCOUNTS BLOCK 2: LOGIN, SESSION, AND NICKNAME HELPERS] START ===
export function authenticateByPassword(rawPassword) {
  const cleaned = String(rawPassword || "").trim();
  if (!cleaned) return null;
  const match = ACCOUNTS.find((acc) => acc.password === cleaned);
  if (!match) return null;
  return {
    id: match.id,
    role: match.role,
    defaultName: match.defaultName,
  };
}

export function getAccountById(id) {
  const match = ACCOUNTS.find((acc) => acc.id === id);
  if (!match) return null;
  return {
    id: match.id,
    role: match.role,
    defaultName: match.defaultName,
    avatarColor: match.avatarColor || "#facc15",
  };
}

export function getAccountDisplayName(accountId, nicknames = {}) {
  const custom = String(nicknames?.[accountId] || "").trim();
  if (custom) return custom;
  const match = ACCOUNTS.find((acc) => acc.id === accountId);
  return match ? match.defaultName : accountId;
}

export function loadHostSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return getAccountById(parsed?.id);
  } catch {
    return null;
  }
}

export function saveHostSession(account) {
  try {
    if (!account?.id) return;
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ id: account.id }));
  } catch {}
}

export function clearHostSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {}
}
// === [ACCOUNTS BLOCK 2: LOGIN, SESSION, AND NICKNAME HELPERS] END ===
