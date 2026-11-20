import { Check, ChevronDown, ChevronUp, Crown, Sparkles, X } from "lucide-react";
import type { Candidate, Phase } from "@/lib/game";
import { phaseLabels } from "@/lib/presentation";
import { places } from "@/lib/roster";

export function Status({ phase }: { phase: Phase }) {
  return <span className={"status status-" + phase}><i aria-hidden="true" />{phaseLabels[phase]}</span>;
}

export function Portrait({ candidate, className = "" }: { candidate: Candidate; className?: string }) {
  const hue = [...candidate.id].reduce((total, char) => total + char.charCodeAt(0), 0) % 6;
  const initials = candidate.name.split(/[\s-]+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <span className={"portrait hue-" + hue + " " + className} aria-hidden="true">
      {candidate.portrait ? (
        // The uploaded file is already served through the game and can change without a rebuild.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={"/api/portrait/" + candidate.portrait} alt="" loading="lazy" />
      ) : <><Sparkles className="portrait-sparkle" size={15} /><span>{initials}</span></>}
    </span>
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
