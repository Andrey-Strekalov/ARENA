export interface Team {
  id: number;
  name: string;
  shortName: string;
  city: string;
  country: string;
  league: string;
  founded: number;
  stadium: string;
  colors: { primary: string; secondary: string };
  titles: number;
  rating: number;
  form: Array<"W" | "D" | "L">;
  description: string;
}

export type SortOption = "name" | "rating" | "titles";
export type View = "home" | "catalog" | "team" | "profile";

export interface Filters {
  query: string;
  league: string;
  sort: SortOption;
  favoritesOnly: boolean;
}

export type UiState =
  | { status: "loading" }
  | { status: "success"; teams: Team[] }
  | { status: "error"; message: string }
  | { status: "empty" };
