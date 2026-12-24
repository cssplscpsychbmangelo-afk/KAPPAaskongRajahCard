import { neon } from '@neondatabase/serverless';
import { normalizeCard } from './card-utils.js';
import { normalizeAdmin } from './admin-auth.js';

/**
 * Neon's HTTP query driver works in Cloudflare Pages Functions as well as in
 * Node. All values are interpolated through the SQL tagged template, so names
 * and messages never become SQL source code.
 */
export function createNeonStore(connectionString) {
  if (!connectionString) throw new Error('A Neon connection string is required.');
  const sql = neon(connectionString);
  let schemaPromise;

  function ensureSchema() {
    if (!schemaPromise) {
      schemaPromise = (async () => {
        await sql`
          CREATE TABLE IF NOT EXISTS christmas_cards (
            id TEXT PRIMARY KEY,
            recipient TEXT NOT NULL,
            recipient_key TEXT NOT NULL,
            sender TEXT,
            message TEXT NOT NULL,
            spotify_url TEXT,
            template TEXT NOT NULL,
            color TEXT NOT NULL,
            decoration TEXT NOT NULL,
            font TEXT NOT NULL,
            owner_token_hash TEXT NOT NULL,
            unlock_at TIMESTAMPTZ NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`ALTER TABLE christmas_cards ADD COLUMN IF NOT EXISTS spotify_url TEXT`;
        await sql`CREATE INDEX IF NOT EXISTS christmas_cards_recipient_idx ON christmas_cards (recipient_key)`;
        await sql`
          CREATE TABLE IF NOT EXISTS christmas_visitors (
            visitor_id TEXT PRIMARY KEY,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS christmas_admin (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            session_secret TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL
          )
        `;
      })().catch((error) => {
        schemaPromise = undefined;
        throw error;
      });
    }
    return schemaPromise;
  }

  function mapCard(row) {
    return row ? normalizeCard(row) : null;
  }

  function mapAdmin(row) {
    return row ? normalizeAdmin(row) : null;
  }

  return {
    kind: 'neon',
    async ensureSchema() {
      await ensureSchema();
    },
    async listByRecipient(recipientKey) {
      await ensureSchema();
      const rows = await sql`
        SELECT * FROM christmas_cards
        WHERE recipient_key = ${recipientKey}
        ORDER BY created_at DESC
      `;
      return rows.map(mapCard);
    },
    async listAllCards() {
      await ensureSchema();
      const rows = await sql`
        SELECT * FROM christmas_cards
        ORDER BY created_at DESC
      `;
      return rows.map(mapCard);
    },
    async getAdmin() {
      await ensureSchema();
      const rows = await sql`SELECT * FROM christmas_admin ORDER BY created_at ASC LIMIT 1`;
      return mapAdmin(rows[0]);
    },
    async createAdmin(account) {
      await ensureSchema();
      const rows = await sql`
        INSERT INTO christmas_admin (
          id, username, password_hash, password_salt, session_secret, created_at
        ) VALUES (
          'primary', ${account.username}, ${account.passwordHash}, ${account.passwordSalt},
          ${account.sessionSecret}, ${account.createdAt}
        )
        ON CONFLICT (id) DO NOTHING
        RETURNING *
      `;
      return mapAdmin(rows[0]);
    },
    async createCard(card) {
      await ensureSchema();
      const rows = await sql`
        INSERT INTO christmas_cards (
          id, recipient, recipient_key, sender, message, spotify_url, template, color,
          decoration, font, owner_token_hash, unlock_at, created_at
        ) VALUES (
          ${card.id}, ${card.recipient}, ${card.recipientKey}, ${card.sender},
          ${card.message}, ${card.spotifyUrl || null}, ${card.template}, ${card.color}, ${card.decoration},
          ${card.font}, ${card.ownerTokenHash}, ${card.unlockAt}, ${card.createdAt}
        )
        RETURNING *
      `;
      return mapCard(rows[0]);
    },
    async getCard(id) {
      await ensureSchema();
      const rows = await sql`SELECT * FROM christmas_cards WHERE id = ${id} LIMIT 1`;
      return mapCard(rows[0]);
    },
    async updateCard(id, card) {
      await ensureSchema();
      const rows = await sql`
        UPDATE christmas_cards SET
          recipient = ${card.recipient},
          recipient_key = ${card.recipientKey},
          sender = ${card.sender},
          message = ${card.message},
          spotify_url = ${card.spotifyUrl || null},
          template = ${card.template},
          color = ${card.color},
          decoration = ${card.decoration},
          font = ${card.font}
        WHERE id = ${id}
        RETURNING *
      `;
      return mapCard(rows[0]);
    },
    async deleteCard(id) {
      await ensureSchema();
      const rows = await sql`DELETE FROM christmas_cards WHERE id = ${id} RETURNING id`;
      return rows.length > 0;
    },
    async recordVisitor(visitorId) {
      await ensureSchema();
      await sql`
        INSERT INTO christmas_visitors (visitor_id) VALUES (${visitorId})
        ON CONFLICT (visitor_id) DO NOTHING
      `;
    },
    async getStats() {
      await ensureSchema();
      const rows = await sql`
        SELECT
          (SELECT COUNT(*) FROM christmas_cards)::int AS card_count,
          (SELECT COUNT(*) FROM christmas_visitors)::int AS visitor_count
      `;
      return { cards: Number(rows[0]?.card_count || 0), visitors: Number(rows[0]?.visitor_count || 0) };
    },
  };
}
