import { useState } from "react";
import { ArrowLeft, Star } from "lucide-react";
import { useActiveChild } from "@/components/family/WhoIsPlaying";
import { CHILDREN } from "@/lib/childProfiles";
import hamadIdle from "@/assets/world/characters/hamad-idle.webp";
import talalIdle from "@/assets/world/characters/talal-idle.webp";
import { speak } from "@/lib/voice";
import {
  balance,
  buy,
  loadShop,
  SHOP_ITEMS,
  wear,
  type ShopItem,
  type ShopState,
} from "@/lib/starShop";

/**
 * Picture-only shop for non-readers: big emoji cards with a star price shown as
 * dots. Tapping a card he can afford buys it; a hat he owns is worn with a tap.
 */
export function StarShop({ earned, onExit }: { earned: number; onExit: () => void }) {
  const { child } = useActiveChild();
  const name = CHILDREN.find((c) => c.id === child)?.name ?? "";
  const [shop, setShop] = useState<ShopState>(() => loadShop());
  const [flash, setFlash] = useState<string | null>(null);
  // A hat he taps but cannot afford yet is tried on for a moment, so he can see what he is saving for.
  const [tryOn, setTryOn] = useState<string | null>(null);
  const left = balance(earned, shop);

  const tap = (item: ShopItem) => {
    const owned = shop.owned.includes(item.id);
    if (owned) {
      if (item.kind === "hat") setShop(wear(item.id));
      return;
    }
    const next = buy(item.id, earned);
    if (next) {
      setShop(next);
      setFlash(item.id);
      window.setTimeout(() => setFlash(null), 900);
      void speak(item.ar, "ar");
    } else {
      if (item.kind === "hat") {
        setTryOn(item.id);
        window.setTimeout(() => setTryOn(null), 2500);
      }
      void speak("ما معك نجوم كفاية", "ar");
    }
  };

  const wornItem = SHOP_ITEMS.find((i) => i.id === (tryOn ?? shop.worn));
  const art = child === "talal" ? talalIdle : child === "hamad" ? hamadIdle : null;

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 pb-10 pt-6">
      <header className="flex items-center justify-between gap-3 pr-14">
        <button
          type="button"
          onClick={onExit}
          aria-label="Back"
          className="grid h-12 w-12 place-items-center rounded-full border-[3px] border-[var(--ink)] bg-white active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-2 rounded-full border-[3px] border-[var(--ink)] bg-white px-4 py-2 text-2xl font-black">
          <Star className="h-7 w-7 fill-primary text-primary" /> {left}
        </div>
      </header>

      <section className="mt-5 grid place-items-center rounded-3xl border-[3px] border-[var(--ink)] bg-white p-5 text-center">
        <p className="text-sm font-bold text-muted-foreground">{name}</p>
        <div className="relative mt-1 flex h-44 items-end justify-center">
          {art ? (
            <img src={art} alt={name} className="h-40 object-contain" />
          ) : (
            <span className="text-8xl leading-none">🧒</span>
          )}
          {wornItem && (
            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 text-6xl leading-none"
            >
              {wornItem.emoji}
            </span>
          )}
        </div>
        <p lang="ar" className="font-arabic mt-3 text-xl">
          دكان النجوم
        </p>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SHOP_ITEMS.map((item) => {
          const owned = shop.owned.includes(item.id);
          const afford = left >= item.price;
          const worn = shop.worn === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => tap(item)}
              aria-label={`${item.en}, ${owned ? "yours" : `${item.price} stars`}`}
              className={`relative flex min-h-36 flex-col items-center justify-center gap-1 rounded-3xl border-[3px] border-[var(--ink)] p-3 shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none ${
                owned ? "bg-[#d7f5c8]" : afford ? "bg-[#fff3b0]" : "bg-white opacity-60"
              } ${flash === item.id ? "scale-110" : ""}`}
            >
              <span className="text-6xl leading-none">{item.emoji}</span>
              <span lang="ar" className="font-arabic text-base">
                {item.ar}
              </span>
              {owned ? (
                <span className="text-sm font-black">
                  {item.kind === "hat" ? (worn ? "✓ on" : "tap to wear") : "✓"}
                </span>
              ) : (
                <span className="flex flex-wrap justify-center gap-0.5" aria-hidden>
                  {Array.from({ length: item.price }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-primary text-primary" />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </main>
  );
}
