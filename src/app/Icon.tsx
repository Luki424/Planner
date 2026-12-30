/** Linien-Icons in einer Strichstärke – sie nehmen die Farbe der Schrift an. */
export function Icon({ d }: { d: string }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
