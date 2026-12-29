// One champion's full record (abilities, skins, lore) from Riot's public Data Dragon CDN.
// It needs no key, so the app reads it directly instead of through the Lanewise API.
import { z } from 'zod';

import { HttpError } from './client';

const CDN = 'https://ddragon.leagueoflegends.com/cdn';

// Descriptions arrive with markup (<br>, <font color=…>): keep line breaks, drop the rest.
const plain = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const text = z.string().transform(plain);

const abilitySchema = z.object({
  name: z.string(),
  description: text,
  image: z.object({ full: z.string() }),
  cooldownBurn: z.string().default(''),
  costBurn: z.string().default(''),
});

const championSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  title: z.string(),
  lore: text,
  tags: z.array(z.string()),
  partype: z.string().default(''),
  info: z.object({
    attack: z.number(),
    defense: z.number(),
    magic: z.number(),
    difficulty: z.number(),
  }),
  allytips: z.array(text).default([]),
  enemytips: z.array(text).default([]),
  // The list also carries chromas (recolours of a skin). They have no artwork of their
  // own, so they are dropped here and the rest of the app sees skins only.
  skins: z
    .array(z.object({ num: z.number(), name: z.string(), parentSkin: z.number().optional() }))
    .transform((skins) =>
      skins.filter((skin) => skin.parentSkin === undefined).map(({ num, name }) => ({ num, name })),
    ),
  spells: z.array(abilitySchema),
  passive: abilitySchema.omit({ cooldownBurn: true, costBurn: true }),
});

const fileSchema = z.object({ data: z.record(z.string(), championSchema) });

type Champion = z.infer<typeof championSchema>;

const fetchChampion = async (version: string, id: string, signal?: AbortSignal) => {
  const response = await fetch(`${CDN}/${version}/data/en_US/champion/${id}.json`, { signal });
  if (!response.ok) {
    throw new HttpError(response.status);
  }
  const champion = fileSchema.parse(await response.json()).data[id];
  if (!champion) {
    throw new HttpError(404);
  }
  return champion;
};

export { fetchChampion };
export type { Champion };
