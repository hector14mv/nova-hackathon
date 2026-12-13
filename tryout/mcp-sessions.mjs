// Links an MCP client to one side of the platform. The person approves it in the browser and passes on a short code.
// The role lives here, on the server: a model can neither choose it nor change it.
import { randomBytes, randomInt } from 'node:crypto';

const MINUTE = 60000, ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROLES = {
  employer: ['import_jobs', 'generate_tryout', 'create_challenge_draft', 'list_challenges', 'get_challenge'],
  candidate: ['list_challenges', 'get_challenge', 'apply_to_challenge', 'download_challenge_materials']
};
export function mcpSessions(now = Date.now) {
  const codes = new Map(), sessions = new Map();
  let misses = [];
  const prune = () => { for (const table of [codes, sessions]) for (const [k, v] of table) if (v.expires <= now()) table.delete(k); };
  return {
    prune,
    // Called only for a browser that has passed the verification step for this subject.
    issue(role, subject, proof) {
      prune();
      if (!Object.hasOwn(ROLES, role) || typeof subject !== 'string' || !subject.trim() || subject.length > 80 || codes.size >= 32) return null;
      const code = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
      codes.set(code, { role, subject: subject.trim(), proof, expires: now() + 10 * MINUTE });
      return { code, role, expires: now() + 10 * MINUTE };
    },
    // One use. Repeated wrong guesses pause redemption.
    redeem(code) {
      prune();
      misses = misses.filter(t => now() - t < MINUTE);
      if (misses.length >= 8) return null;
      const key = String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''), item = codes.get(key);
      if (!item) { misses.push(now()); return null; }
      codes.delete(key);
      if (sessions.size >= 64) return null;
      const session = randomBytes(24).toString('hex'), expires = now() + 8 * 60 * MINUTE;
      sessions.set(session, { ...item, expires });
      return { session, role: item.role, subject: item.subject, proof: item.proof, expires };
    },
    get(session) {
      prune();
      return typeof session === 'string' && /^[a-f0-9]{48}$/.test(session) ? sessions.get(session) ?? null : null;
    },
    // A linked client keeps to its side. An unlinked one can read the public catalogue and prepare drafts a person must review.
    may(session, tool) {
      const account = this.get(session);
      return account ? ROLES[account.role].includes(tool) : session === undefined && tool !== 'generate_tryout';
    },
    end(session) { return sessions.delete(session); }
  };
}
