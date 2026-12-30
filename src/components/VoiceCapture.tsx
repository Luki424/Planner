import { Icon } from '../app/Icon';
import { SYMBOLE } from '../domain/symbole';
import { useCallback, useState } from 'react';
import { knownMembers } from '../domain/people';
import type { Member } from '../domain/types';
import { describeParsed, parseUtterance, type Parsed, type ParseMode } from '../domain/voice';
import { useSpeech } from '../hooks/useSpeech';
import { amUnterenRand, useVisualViewport } from '../hooks/useVisualViewport';

type Props = {
  mode: ParseMode;
  /** Bekannte Personen – damit "… für Svenja" als Zuständigkeit ankommt. */
  members?: Member[];
  today: string;
  /** Wird mit dem bestätigten Ergebnis aufgerufen. */
  onAccept: (parsed: Parsed) => void;
  label: string;
};

/**
 * Mikrofon-Knopf mit Bestätigungsschritt: Gesprochenes wird gedeutet und
 * erst nach Sichtkontrolle übernommen. Spracherkennung verhört sich zu oft,
 * als dass ein Termin ungeprüft im Kalender landen sollte.
 */
export function VoiceCapture({ mode, members = [], today, onAccept, label }: Props) {
  const [draft, setDraft] = useState<{ parsed: Parsed; heard: string } | null>(null);
  const [unparsed, setUnparsed] = useState<string | null>(null);

  const handleResult = useCallback(
    (text: string) => {
      const parsed = parseUtterance(text, today, mode, members);
      if (parsed) {
        setUnparsed(null);
        setDraft({ parsed, heard: text });
      } else {
        setDraft(null);
        setUnparsed(text);
      }
    },
    [mode, today, members],
  );

  const speech = useSpeech(handleResult);
  const offen = Boolean(
    speech.status === 'listening' || speech.interim || draft || unparsed || speech.message,
  );
  /*
   * Solange das Feld steht, hängt es am sichtbaren Ausschnitt statt am
   * Layout – sonst wandert es beim Zoomen aus dem Bild, und man sieht nicht
   * mehr, ob das Diktat angekommen ist.
   */
  const sichtfeld = useVisualViewport(offen);

  if (!speech.supported) {
    return (
      <button
        className="btn mic"
        disabled
        title="Dieser Browser bietet keine Spracherkennung. Chrome oder Safari können das."
      >
        <span aria-hidden="true">
          <Icon d={SYMBOLE.mikrofon} />
        </span>
        <span className="mic-label">Diktieren</span>
      </button>
    );
  }

  const listening = speech.status === 'listening';

  return (
    <>
      {/*
        Beschriftet statt nur bebildert: ein Mikrofonsymbol allein wurde als
        Verzierung gelesen, nicht als Knopf. Im Aufnahmezustand sagt der
        Knopf, was ein Tippen jetzt bewirkt.
      */}
      <button
        className={`btn mic${listening ? ' listening' : ''}`}
        onClick={() => (listening ? speech.stop() : speech.start())}
        aria-label={listening ? 'Aufnahme beenden' : label}
        title={label}
      >
        <span aria-hidden="true"><Icon d={listening ? SYMBOLE.stopp : SYMBOLE.mikrofon} /></span>
        <span className="mic-label">{listening ? 'Fertig' : 'Diktieren'}</span>
      </button>

      {offen && (
        <div
          className="voice-panel"
          role="status"
          /*
           * Ungezoomt bleibt das Feld über der Navigationsleiste – so, wie
           * es getestet ist. Im Zoom rückt es an den unteren Rand des
           * sichtbaren Ausschnitts: Dort ist von der Leiste ohnehin nichts
           * zu sehen, und jeder Pixel zählt.
           */
          style={amUnterenRand(sichtfeld, sichtfeld.scale > 1.02 ? 12 : 84)}
        >
          {listening && (
            <p className="voice-live">
              <span className="pulse" aria-hidden />
              <span className="voice-live-text">{speech.interim || 'Sprich einfach los …'}</span>
            </p>
          )}

          {speech.message && <p className="voice-message warn">{speech.message}</p>}

          {unparsed && (
            <div className="voice-result">
              <p className="voice-message warn">Daraus konnte ich nichts erkennen:</p>
              <p className="voice-heard">„{unparsed}"</p>
              <div className="button-row">
                <button className="btn ghost" onClick={() => setUnparsed(null)}>
                  Verwerfen
                </button>
                <button className="btn" onClick={() => speech.start()}>
                  Nochmal
                </button>
              </div>
            </div>
          )}

          {draft && (
            <div className="voice-result">
              <p className="voice-heard">„{draft.heard}"</p>
              <p className="voice-parsed">
                {describeParsed(draft.parsed)}
                {draft.parsed.kind !== 'shopping' &&
                  draft.parsed.memberIds.length > 0 &&
                  ` · für ${knownMembers(draft.parsed.memberIds, members)
                    .map((m) => m.name)
                    .join(' und ')}`}
              </p>
              <div className="button-row">
                <button className="btn ghost" onClick={() => setDraft(null)}>
                  Verwerfen
                </button>
                <button className="btn" onClick={() => speech.start()}>
                  Nochmal
                </button>
                <span className="spacer" />
                <button
                  className="btn primary"
                  onClick={() => {
                    onAccept(draft.parsed);
                    setDraft(null);
                  }}
                >
                  Übernehmen
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
