import areas from "./areas";

export const LOCALITY_DATA: Record<string, string[]> = areas;

export const CITIES = Object.keys(LOCALITY_DATA);

export function getAllLocalities(): string[] {
  return Object.values(LOCALITY_DATA).flat();
}

export function findCityForLocality(locality: string): string | null {
  for (const [city, localities] of Object.entries(LOCALITY_DATA)) {
    if (localities.some((l) => l.toLowerCase() === locality.toLowerCase())) {
      return city;
    }
  }
  return null;
}
