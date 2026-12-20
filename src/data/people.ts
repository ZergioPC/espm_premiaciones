import type { Person, StarBit } from "../lib/types"

export const YEAR = 2026

const person = (
  name: string,
  slug: string,
  regular_appearances: number,
  star_appearances = 0,
): Person => ({
  id: slug,
  slug,
  name,
  regular_appearances,
  star_appearances,
  photo_url: `/people/${slug}.webp`,
})

// Lista de "Apariciones de tertulianos" de data.txt + las personas que solo
// aparecieron en "Apariciones estelares". Los totales regulares ya excluyen
// las estelares ( ej. Fernando Cardenete: 29 regulares / 31 estelares ).
export const people: Person[] = [
  person("Toad", "toad", 201, 1),
  person("Bukstrike", "bukstrike", 140, 4),
  person("Mharoder", "mharoder", 134),
  person("Jordi LMK", "jordi-lmk", 114, 4),
  person("Mfreak", "mfreak", 114, 1),
  person("Kharasu", "kharasu", 74, 10),
  person("Anngirv", "anngirv", 36, 2),
  person("Fernando Cardenete", "fernando-cardenete", 29, 31),
  person("F1re", "f1re", 29),
  person("Champi", "champi", 24, 13),
  person("Teshrak", "teshrak", 23),
  person("El_Yuste", "el-yuste", 17, 13),
  person("FalcoLOL", "falcolol", 17),
  person("BebeCaster", "bebecaster", 7, 6),
  person("Machuki", "machuki", 4),
  person("El Rodgo", "el-rodgo", 4),
  person("Katarsis", "katarsis", 4),
  person("Jaime Mellado", "jaime-mellado", 3, 1),
  person("Control", "control", 3, 1),
  person("PauSempai", "pau-sempai", 2),
  person("Gaax", "gaax", 2),
  person("Whitenesh", "whitenesh", 2),
  person("Skain", "skain", 1),
  person("MauroGarih", "maurogarih", 1, 2),
  person("Karches", "karches", 1),
  person("xDisgrce", "xdisgrce", 1, 1),
  person("Xixauxas", "xixauxas", 1),
  person("Blob", "blob", 1, 15),
  person("Indar Barcelona", "indar-barcelona", 1),
  person("Kuentin", "kuentin", 1, 2),
  person("Rhuckz", "rhuckz", 1),
  person("Epamynondas", "epamynondas", 1),
  person("ElDvD", "eldvd", 1),
  person("Bouzyz", "bouzyz", 1, 2),

  // Solo apariciones estelares
  person("JC (Jose Carlos LES)", "jc", 0, 6),
  person("Melzhet", "melzhet", 0, 3),
  person("CabraMaravilla", "cabramaravilla", 0, 1),
  person("Jose Ceo Giantx", "jose-ceo-giantx", 0, 1),
  person("DarthYellow", "darthyellow", 0, 6),
  person("Eros (El dictador Romano)", "eros", 0, 6),
  person("SK Owner", "sk-owner", 0, 1),
  person("G2 Isma", "g2-isma", 0, 1),
  person("KOI Resett", "koi-resett", 0, 2),
  person("Lyon Jarvan", "lyon-jarvan", 0, 1),
  person("Misrra", "misrra", 0, 1),
  person("G2 Rodrigo", "g2-rodrigo", 0, 1),
  person("Guilhoto", "guilhoto", 0, 3),
  person("Legolas", "legolas", 0, 1),
]

// Apariciones estelares que son gags y no personas ( se guardan aparte para
// no mezclarlas en la tierlist ni en el ranking de tertulianos ).
export const starBits: StarBit[] = [
  { id: "culo-mharoder", name: "Posible culo de Mharoder", appearances: 2 },
  { id: "of-mharoder", name: "Posible OF de Mharoder", appearances: 1 },
  { id: "cuervito-kharasu", name: "Cuervito de Kharasu", appearances: 1 },
  { id: "llama-peruana", name: "Foto de Llama Peruana", appearances: 1 },
]
