export interface Philosopher {
  id: string;
  name: string;
  birthYear: number | null;
  deathYear: number | null;
  birthPlace: string | null;
  tradition: string | null;
  philosophicalSchools: string[];
  biography: string | null;
  majorIdeas: string[];
  majorWorks: string[];
  portraitUrl: string | null;
  portraitCredit: string | null;
}

export interface Passage {
  id: string;
  philosopherId: string;
  dailyOrder: number;
  text: string;
  workTitle: string | null;
  publicationYear: number | null;
  originalLanguage: string | null;
  translationLanguage: string | null;
  translator: string | null;
  passageSourceName: string | null;
  passageSourceUrl: string | null;
  explanation: string | null;
  explanationSourceName: string | null;
  explanationSourceUrl: string | null;
}

export interface GameData {
  passages: Passage[];
  philosophers: Philosopher[];
}
