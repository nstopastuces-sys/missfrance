import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crown, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Candidate, Phase } from "@/lib/game";
import { candidatePortraits, phaseLabels } from "@/lib/presentation";
import { places } from "@/lib/roster";

export function Status({ phase }: { phase: Phase }) {
  return <span className={"status status-" + phase}><i aria-hidden="true" />{phaseLabels[phase]}</span>;
}

export const portraitUrl = (key: string) => "/api/portrait/" + key;

export function Portrait({ candidate, photo = candidate.portrait, className = "" }: { candidate: Candidate; photo?: string | null; className?: string }) {
  const hue = [...candidate.id].reduce((total, char) => total + char.charCodeAt(0), 0) % 6;
  const initials = candidate.name.split(/[\s-]+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <span className={"portrait hue-" + hue + " " + className} aria-hidden="true">
      {photo ? (
        // The uploaded file is already served through the game and can change without a rebuild.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={portraitUrl(photo)} alt="" loading="lazy" />
      ) : <><Sparkles className="portrait-sparkle" size={15} /><span>{initials}</span></>}
    </span>
  );
}

export function PortraitGallery({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [selected, setSelected] = useState(0);
  const photos = candidatePortraits(candidate);
  const index = Math.min(selected, photos.length - 1);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function move(step: number) {
    setSelected((index + step + photos.length) % photos.length);
  }

  return (
    <dialog ref={dialog} className="portrait-gallery" aria-labelledby={title} onClose={onClose} onKeyDown={(event) => {
      if (photos.length < 2) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
      <header className="portrait-gallery-header">
        <div><h2 id={title}>{candidate.name}</h2><p>{candidate.region}</p></div>
        <button type="button" className="icon-button" aria-label="Fermer la galerie" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="portrait-gallery-photo" src={portraitUrl(photos[index])} alt={candidate.name} />
      {photos.length > 1 && <div className="portrait-gallery-controls">
        <button type="button" className="icon-button" aria-label="Photo précédente" onClick={() => move(-1)}><ChevronLeft size={22} /></button>
        <span aria-live="polite">{index + 1} / {photos.length}</span>
        <button type="button" className="icon-button" aria-label="Photo suivante" onClick={() => move(1)}><ChevronRight size={22} /></button>
      </div>}
    </dialog>
  );
}

type Selection = {
  picks: string[];
  candidates: Candidate[];
  locked?: boolean;
  onChange?: (picks: string[]) => void;
};

export function PickSlots({ picks, candidates, locked, onChange }: Selection) {
  function move(index: number, step: number) {
    const next = [...picks];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange?.(next);
  }

  return (
    <ol className="pick-list">
      {places.map((place, index) => {
        const candidate = candidates.find(({ id }) => id === picks[index]);
        return (
          <li key={place} className={candidate ? "filled" : ""}>
            <span className="pick-rank" aria-hidden="true">{index === 0 ? <Crown size={17} /> : index + 1}</span>
            <span className="pick-info"><small>{place}</small><strong>{candidate?.region ?? "Place libre"}</strong></span>
            {candidate && !locked && onChange && (
              <span className="rank-actions">
                <button type="button" className="icon-button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={"Monter " + candidate.region}><ChevronUp size={17} /></button>
                <button type="button" className="icon-button" disabled={index >= picks.length - 1} onClick={() => move(index, 1)} aria-label={"Descendre " + candidate.region}><ChevronDown size={17} /></button>
                <button type="button" className="icon-button" onClick={() => onChange(picks.filter((_, i) => i !== index))} aria-label={"Retirer " + candidate.region}><X size={16} /></button>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Feedback({ error, message }: { error?: string | null; message?: string | null }) {
  return error ? <p className="feedback error" role="alert">{error}</p>
    : message ? <p className="feedback success" role="status"><Check size={17} />{message}</p>
    : null;
}

export function QR({ url }: { url: string }) {
  return (
    <div className="qr-block">
      <a href={url} className="qr-image" aria-label="Ouvrir le jeu">
        {/* QR generated on demand for the same address as the link. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/api/qr" width="160" height="160" alt="QR code pour rejoindre le jeu" />
      </a>
      <a href={url} className="qr-url">{new URL(url).host}</a>
    </div>
  );
}
