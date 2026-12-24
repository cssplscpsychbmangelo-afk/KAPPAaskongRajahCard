import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { normalizeCard } from '../shared/card-utils.js';
import { normalizeAdmin } from '../shared/admin-auth.js';

const dataFile = resolve(process.cwd(), '.data', 'dear-christmas.json');
let state = { cards: [], visitors: [], admin: null };
let loadPromise;
let writeQueue = Promise.resolve();

async function load() {
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const raw = await readFile(dataFile, 'utf8');
        const parsed = JSON.parse(raw);
        state = {
          cards: Array.isArray(parsed.cards) ? parsed.cards.map(normalizeCard) : [],
          visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
          admin: parsed.admin ? normalizeAdmin(parsed.admin) : null,
        };
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        await mkdir(dirname(dataFile), { recursive: true });
        await writeFile(dataFile, JSON.stringify(state, null, 2));
      }
    })().catch((error) => {
      loadPromise = undefined;
      throw error;
    });
  }
  return loadPromise;
}

function persist() {
  // Serialize writes so simultaneous card submissions cannot overwrite one another.
  writeQueue = writeQueue.then(async () => {
    await mkdir(dirname(dataFile), { recursive: true });
    const temporary = `${dataFile}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(state, null, 2));
    await rename(temporary, dataFile);
  });
  return writeQueue;
}

function copy(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

export function createLocalStore() {
  return {
    kind: 'local',
    async ensureSchema() {
      await load();
    },
    async listByRecipient(recipientKey) {
      await load();
      return copy(state.cards.filter((card) => card.recipientKey === recipientKey));
    },
    async listAllCards() {
      await load();
      return copy(state.cards);
    },
    async getAdmin() {
      await load();
      return copy(state.admin);
    },
    async createAdmin(account) {
      await load();
      if (state.admin) return null;
      state.admin = normalizeAdmin(account);
      await persist();
      return copy(state.admin);
    },
    async createCard(card) {
      await load();
      const saved = normalizeCard(card);
      state.cards.unshift(saved);
      await persist();
      return copy(saved);
    },
    async getCard(id) {
      await load();
      return copy(state.cards.find((card) => card.id === id) || null);
    },
    async updateCard(id, card) {
      await load();
      const index = state.cards.findIndex((item) => item.id === id);
      if (index < 0) return null;
      state.cards[index] = { ...state.cards[index], ...normalizeCard(card), id };
      await persist();
      return copy(state.cards[index]);
    },
    async deleteCard(id) {
      await load();
      const before = state.cards.length;
      state.cards = state.cards.filter((card) => card.id !== id);
      if (state.cards.length !== before) await persist();
      return state.cards.length !== before;
    },
    async recordVisitor(visitorId) {
      await load();
      if (!state.visitors.includes(visitorId)) {
        state.visitors.push(visitorId);
        await persist();
      }
    },
    async getStats() {
      await load();
      return { cards: state.cards.length, visitors: state.visitors.length };
    },
  };
}
