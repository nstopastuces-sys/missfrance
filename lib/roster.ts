export const roster = [
  ["alsace", "Alsace", "Chiara Blazevic"],
  ["aquitaine", "Aquitaine", "Solène Videau"],
  ["auvergne", "Auvergne", "Lina Berthelier"],
  ["bourgogne", "Bourgogne", "Ilona Perrot"],
  ["bretagne", "Bretagne", "Margot Ferré-Bernard"],
  ["centre-val-de-loire", "Centre-Val de Loire", "Justine Bourrelier"],
  ["champagne-ardenne", "Champagne-Ardenne", "Céline Leduc"],
  ["corse", "Corse", "Satine Nomary"],
  ["cote-d-azur", "Côte d’Azur", "May Haoues"],
  ["franche-comte", "Franche-Comté", "Emma Ninot"],
  ["guadeloupe", "Guadeloupe", "Julia Désirée"],
  ["guyane", "Guyane", "Sandra Justine"],
  ["ile-de-france", "Île-de-France", "Camilla Alash"],
  ["languedoc", "Languedoc", "Candice Gauch"],
  ["limousin", "Limousin", "Élise Escuriol"],
  ["lorraine", "Lorraine", "Léane Froment"],
  ["martinique", "Martinique", "Maureen-Alycia Lucéa-Merlin"],
  ["mayotte", "Mayotte", "Emma Saïd Issouf"],
  ["midi-pyrenees", "Midi-Pyrénées", "Carla Rachail"],
  ["nord-pas-de-calais", "Nord-Pas-de-Calais", "Shana Mendes"],
  ["normandie", "Normandie", "Pauline Gourlez"],
  ["nouvelle-caledonie", "Nouvelle-Calédonie", "Lana Prost"],
  ["pays-de-la-loire", "Pays de la Loire", "Maëlle Hamon"],
  ["picardie", "Picardie", "Marie Villez"],
  ["poitou-charentes", "Poitou-Charentes", "Mandy Goudal"],
  ["provence", "Provence", "Ophélie Vitalbo"],
  ["reunion", "Réunion", "Laetitia Roguet"],
  ["rhone-alpes", "Rhône-Alpes", "Julia Grid-Costantino"],
  ["roussillon", "Roussillon", "Juliette Gauthier"],
  ["saint-martin-saint-barthelemy", "Saint-Martin et Saint-Barthélemy", "Naïla Parotte"],
  ["tahiti", "Tahiti", "Leia Diard"],
] as const;

export const places = ["Miss France 2027", "1ʳᵉ dauphine", "2ᵉ dauphine", "3ᵉ dauphine", "4ᵉ dauphine"];
export const avatars = ["🦊", "🦄", "🐱", "🐼", "🦉", "🐸", "🦁", "🐙", "🦋", "🐨", "🐝", "🦖", "🍿", "👑", "✨", "🎩", "🔮"] as const;
export const jokes = [
  "Madame Irma valide ton pronostic.",
  "Même Jean-Pierre Foucault n’avait pas vu ça venir.",
  "Le jury du canapé a parlé !",
  "Ta boule de cristal a besoin de nouvelles piles.",
  "Le comité des experts en chips approuve ce choix.",
];

export function searchKey(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'").toLocaleLowerCase("fr");
}
