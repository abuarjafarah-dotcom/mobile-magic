// The one animal registry: facts (animals.ts) joined to pictures (art.ts).
import { ANIMALS } from "./animals";
import { ANIMAL_ART, type AnimalArt } from "./art";
import type { Animal } from "./types";

export type RegisteredAnimal = Animal & { art: AnimalArt };
export const OCEAN_REGISTRY: RegisteredAnimal[] = ANIMALS.map((a) => ({
  ...a,
  art: ANIMAL_ART[a.id]!,
}));
