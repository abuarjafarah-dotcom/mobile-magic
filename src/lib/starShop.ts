/**
 * Star shop: stars the boys earn can be spent on things to wear and keep.
 * The store is per child (it is not a shared key, so profile switching parks it
 * with the rest of that child's progress). Balance = stars earned − price of
 * everything owned, so spending never touches the game's own star counter.
 */

export type ShopKind = "hat" | "sticker";
export type ShopItem = {
  id: string;
  kind: ShopKind;
  emoji: string;
  price: number;
  en: string;
  ar: string;
};

export const SHOP_ITEMS: readonly ShopItem[] = [
  { id: "hat-crown", kind: "hat", emoji: "👑", price: 10, en: "Crown", ar: "تاج" },
  { id: "hat-cap", kind: "hat", emoji: "🧢", price: 6, en: "Cap", ar: "كاب" },
  { id: "hat-party", kind: "hat", emoji: "🥳", price: 8, en: "Party hat", ar: "قبعة حفلة" },
  { id: "hat-cowboy", kind: "hat", emoji: "🤠", price: 12, en: "Cowboy hat", ar: "قبعة كاوبوي" },
  { id: "hat-wizard", kind: "hat", emoji: "🧙", price: 15, en: "Wizard hat", ar: "قبعة ساحر" },
  { id: "st-rocket", kind: "sticker", emoji: "🚀", price: 4, en: "Rocket", ar: "صاروخ" },
  { id: "st-dino", kind: "sticker", emoji: "🦕", price: 5, en: "Dinosaur", ar: "ديناصور" },
  { id: "st-rainbow", kind: "sticker", emoji: "🌈", price: 5, en: "Rainbow", ar: "قوس قزح" },
  { id: "st-moon", kind: "sticker", emoji: "🌙", price: 4, en: "Moon", ar: "قمر" },
  { id: "st-camel", kind: "sticker", emoji: "🐪", price: 6, en: "Camel", ar: "جمل" },
  { id: "st-olive", kind: "sticker", emoji: "🫒", price: 3, en: "Olive", ar: "زيتون" },
];

/** `gifted` items came free from the star jar, so they never count as spent. */
export type ShopState = { owned: string[]; worn: string | null; gifted?: string[] };

const KEY = "star-shop-v1";
const EMPTY: ShopState = { owned: [], worn: null };

export const itemById = (id: string | null | undefined) =>
  SHOP_ITEMS.find((i) => i.id === id) ?? null;

export function loadShop(): ShopState {
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<ShopState>;
    const owned = Array.isArray(p.owned) ? p.owned.filter((id) => itemById(id)) : [];
    const worn = typeof p.worn === "string" && owned.includes(p.worn) ? p.worn : null;
    const gifted = Array.isArray(p.gifted) ? p.gifted.filter((id) => owned.includes(id)) : [];
    return { owned, worn, gifted };
  } catch {
    return EMPTY;
  }
}

function save(s: ShopState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the shop just forgets */
  }
}

export const spent = (s: ShopState) =>
  s.owned.reduce((n, id) => n + (s.gifted?.includes(id) ? 0 : (itemById(id)?.price ?? 0)), 0);

export const balance = (earned: number, s: ShopState) => Math.max(0, earned - spent(s));

/** Returns the new state, or null when he cannot afford it or already owns it. */
export function buy(id: string, earned: number): ShopState | null {
  const s = loadShop();
  const item = itemById(id);
  if (!item || s.owned.includes(id) || balance(earned, s) < item.price) return null;
  const next: ShopState = {
    ...s,
    owned: [...s.owned, id],
    worn: item.kind === "hat" ? id : s.worn,
  };
  save(next);
  return next;
}

/** Wear a hat he owns, or tap the worn one again to take it off. */
export function wear(id: string): ShopState {
  const s = loadShop();
  if (!s.owned.includes(id) || itemById(id)?.kind !== "hat") return s;
  const next = { ...s, worn: s.worn === id ? null : id };
  save(next);
  return next;
}

/** The emoji of the hat he is wearing, for the world and headers. */
export const wornEmoji = () => itemById(loadShop().worn)?.emoji ?? null;

/**
 * Star-jar surprise: give him one thing he doesn't own yet, free.
 * Returns the item, or null when he already owns everything.
 */
export function giftRandom(): ShopItem | null {
  const s = loadShop();
  const left = SHOP_ITEMS.filter((i) => !s.owned.includes(i.id));
  if (!left.length) return null;
  const item = left[Math.floor(Math.random() * left.length)]!;
  save({
    owned: [...s.owned, item.id],
    worn: item.kind === "hat" ? item.id : s.worn,
    gifted: [...(s.gifted ?? []), item.id],
  });
  return item;
}
