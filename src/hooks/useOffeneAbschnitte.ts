import { useCallback, useState } from 'react';

const SCHLUESSEL = 'planner:mehr-offen';

function lade(): Set<string> {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    return new Set(roh ? (JSON.parse(roh) as string[]) : []);
  } catch {
    return new Set();
  }
}

/**
 * Welche Abschnitte offen sind – je Gerät. Am Rechner lässt man vielleicht
 * alles offen, am Handy nur den einen, den man gerade braucht.
 */
export function useOffeneAbschnitte() {
  const [offen, setOffen] = useState<Set<string>>(lade);

  const speichern = (neu: Set<string>) => {
    try {
      localStorage.setItem(SCHLUESSEL, JSON.stringify([...neu]));
    } catch {
      // ohne Ablage gilt es eben nur bis zum Schließen
    }
    return neu;
  };

  const umschalten = useCallback((id: string, auf: boolean) => {
    setOffen((alt) => {
      const neu = new Set(alt);
      if (auf) neu.add(id);
      else neu.delete(id);
      return speichern(neu);
    });
  }, []);

  const alle = useCallback((ids: string[] | null) => {
    setOffen(() => speichern(new Set(ids ?? [])));
  }, []);

  return { offen, umschalten, alle };
}
