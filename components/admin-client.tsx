"use client";

import { Camera, ChevronDown, ClipboardList, Crown, Download, Link2, LockKeyhole, Pencil, RotateCcw, Settings2, Sparkles, Trash2, Users } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { AdminAction, AdminGame, Candidate, Player } from "@/lib/game";
import { browserUuid, copyLink, errorText, requestJson, send, usePolling } from "@/lib/client";
import { candidatePortraits, publicGame } from "@/lib/presentation";
import { avatars, places, searchKey } from "@/lib/roster";
import { GameDisplay } from "./screen";
import { Feedback, PickSlots, Portrait, portraitUrl, QR, Status } from "./shared";

const api = "/api/admin";
const tabs = ["Soirée", "QR et classements", "Participants", "Candidates"] as const;
type Run = (action: AdminAction, success: string) => Promise<boolean>;
type Upload = (form: FormData, success: string) => Promise<boolean>;
type Tab = (typeof tabs)[number];

function TopFiveForm({ candidates, ordered, initial = [], disabled, onSubmit }: {
  candidates: Candidate[]; ordered: boolean; initial?: string[]; disabled: boolean; onSubmit: (picks: string[]) => void;
}) {
  const [picks, setPicks] = useState<string[]>(() => Array.from({ length: 5 }, (_, index) => initial[index] ?? ""));
  return <form className="admin-selects" onSubmit={(event) => { event.preventDefault(); onSubmit(picks); }}>
    {picks.map((selected, index) => (
      <label key={places[index]}>{ordered ? places[index] : "Finaliste " + (index + 1)}
        <span className="select-wrap">
          <select value={selected} required disabled={disabled} onChange={(event) => setPicks((values) => values.map((value, i) => i === index ? event.target.value : value))}>
            <option value="">Choisir une candidate</option>
            {candidates.map(({ id, region, name }) => <option key={id} value={id} disabled={selected !== id && picks.includes(id)}>{region} — {name}</option>)}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </span>
      </label>
    ))}
    <button className="button primary" type="submit" disabled={disabled || picks.some((id) => !id)}>
      {ordered ? "Enregistrer le résultat officiel" : "Annoncer les cinq finalistes"}
    </button>
  </form>;
}

function Evening({ game, busy, run }: { game: AdminGame; busy: boolean; run: Run }) {
  return (
    <div className="admin-grid">
      <section className="panel admin-panel">
        <div className="section-heading"><h2><ClipboardList size={21} /> Déroulement</h2><Status phase={game.phase} /></div>
        {(game.phase === "open" || game.phase === "locked") && <div className="admin-row">
          <p>{game.phase === "open" ? "Les joueurs peuvent enregistrer et modifier leur Top 5." : "Les pronostics du jury et les favorites sont maintenant visibles."}</p>
          {game.phase === "open"
            ? <button className="button primary" disabled={busy} onClick={() => void run({ type: "phase", phase: "locked" }, "Pronostics verrouillés.")}><LockKeyhole size={17} /> Clôturer les pronostics</button>
            : <button className="button secondary" disabled={busy} onClick={() => void run({ type: "phase", phase: "open" }, "Pronostics rouverts.")}>Rouvrir les pronostics</button>}
        </div>}
        {(game.phase === "locked" || game.phase === "finalists") && <details className="admin-details" open={game.phase === "locked" || undefined}>
          <summary><strong>{game.phase === "finalists" ? "Modifier les finalistes" : "Annoncer les finalistes"}</strong></summary>
          <TopFiveForm key={game.finalists.join(",")} candidates={game.candidates} ordered={false} initial={game.finalists} disabled={busy}
            onSubmit={(picks) => void run({ type: "finalists", picks }, "Finalistes annoncées et scores provisoires publiés.")} />
        </details>}
        {game.phase === "finalists" && <>
          <h3>Classement officiel</h3>
          <TopFiveForm key={game.pendingResult.join(",") || game.finalists.join(",")} candidates={game.candidates.filter(({ id }) => game.finalists.includes(id))}
            ordered initial={game.pendingResult} disabled={busy}
            onSubmit={(picks) => void run({ type: "prepareResult", picks }, "Résultat officiel enregistré. Il est prêt à être révélé.")} />
          {game.pendingResult.length === 5 && <button className="button primary reveal-button" disabled={busy} onClick={() => {
            if (window.confirm("Révéler le résultat final et les scores sur tous les écrans ?")) void run({ type: "reveal" }, "Résultat final révélé !");
          }}><Sparkles size={18} /> Révéler le grand résultat</button>}
        </>}
        {game.phase === "final" && <PickSlots candidates={game.candidates} picks={game.result} locked />}
      </section>
      <div className="admin-stack">
        <section className="panel admin-panel admin-qr">
          <h2><Users size={21} /> Inviter le jury</h2>
          <p>Les invités choisissent leur pseudo après avoir scanné ce QR code.</p>
          <QR url={game.joinUrl} />
        </section>
        <section className="panel admin-panel">
          <h2>Gestion de la partie</h2>
          <p>{game.predictions.length} / {game.players.length} pronostics remis</p>
          <div className="admin-tools">
            <a className="button secondary" href="/api/admin/export"><Download size={17} /> Exporter le CSV</a>
            <button className="button danger" disabled={busy} onClick={() => {
              if (window.confirm("Effacer les pronostics et les résultats, puis rouvrir le jeu ? Les participants et portraits seront conservés.")) {
                void run({ type: "reset" }, "Partie réinitialisée. Les pronostics sont ouverts.");
              }
            }}><RotateCcw size={17} /> Réinitialiser</button>
          </div>
        </section>
      </div>
    </div>
  );
}

function PlayerForm({ player, busy, run, cancel }: { player?: Player; busy: boolean; run: Run; cancel?: () => void }) {
  const [name, setName] = useState(player?.name ?? "");
  const [avatar, setAvatar] = useState(player?.avatar ?? avatars[0]);
  const knownId = useRef(player?.id);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    knownId.current ??= browserUuid();
    const saved = await run({ type: player ? "editPlayer" : "addPlayer", id: knownId.current, name, avatar },
      player ? "Participant modifié." : "Participant ajouté.");
    if (!saved) return;
    if (player) cancel?.();
    else {
      setName("");
      setAvatar(avatars[0]);
      knownId.current = undefined;
    }
  }
  return <form className="player-form" onSubmit={(event) => void submit(event)}>
    <label>Pseudo<input required value={name} maxLength={32} onChange={(event) => setName(event.target.value)} /></label>
    <label>Avatar<span className="select-wrap"><select value={avatar} onChange={(event) => setAvatar(event.target.value)}>
      {avatars.map((value) => <option key={value} value={value}>{value}</option>)}
    </select><ChevronDown size={17} aria-hidden="true" /></span></label>
    <div className="form-actions"><button className="button primary" type="submit" disabled={busy || !name.trim()}>{player ? "Enregistrer" : "Ajouter"}</button>
      {cancel && <button className="button secondary" type="button" onClick={cancel}>Annuler</button>}</div>
  </form>;
}

function Participants({ game, busy, run, notify }: { game: AdminGame; busy: boolean; run: Run; notify: (message: string, error?: boolean) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const votes = new Map(game.predictions.map(({ playerId, picks }) => [playerId, picks]));

  return <div className="admin-stack">
    <section className="panel admin-panel"><h2><Users size={22} /> Ajouter un participant</h2><PlayerForm busy={busy} run={run} /></section>
    <section className="panel admin-panel"><div className="section-heading"><h2>Participants</h2><span className="counter">{game.players.length}</span></div>
      {game.players.length === 0 && <p>Ajoute les pseudos du jury pour ouvrir le jeu aux invités.</p>}
      <div className="admin-list">
        {game.players.map((player) => {
          const picks = votes.get(player.id);
          return <article key={player.id} className="admin-list-item">
            <div className="admin-list-line">
              <div className="participant-name"><span>{player.avatar}</span><div><strong>{player.name}</strong><small>{picks ? "Pronostic terminé" : "En attente"}</small></div></div>
              <div className="admin-action-icons">
                <button type="button" className="icon-button" title="Invitation personnelle" aria-label={"Invitation de " + player.name} onClick={async () => {
                  const url = new URL(game.joinUrl);
                  url.searchParams.set("joueur", player.id);
                  try { if (await copyLink(url.toString())) notify("Lien d’invitation copié."); }
                  catch (error) { notify(errorText(error), true); }
                }}><Link2 size={18} /></button>
                <button type="button" className="icon-button" disabled={busy} aria-label={"Modifier " + player.name} onClick={() => setEditing(player.id)}><Pencil size={17} /></button>
                <button type="button" className="icon-button danger" disabled={busy} aria-label={"Supprimer " + player.name} onClick={() => {
                  if (window.confirm("Supprimer " + player.name + " et son éventuel pronostic ?")) void run({ type: "deletePlayer", id: player.id }, "Participant supprimé.");
                }}><Trash2 size={17} /></button>
              </div>
            </div>
            {editing === player.id && <PlayerForm key={player.id} player={player} busy={busy} run={run} cancel={() => setEditing(null)} />}
            {picks && <details className="admin-details"><summary>Voir le pronostic</summary><PickSlots candidates={game.candidates} picks={picks} locked /></details>}
          </article>;
        })}
      </div>
    </section>
  </div>;
}

function CandidateEditor({ candidate, busy, run, upload }: { candidate: Candidate; busy: boolean; run: Run; upload: Upload }) {
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photos = candidatePortraits(candidate);

  async function savePhoto(replace = false) {
    if (!file) return;
    const form = new FormData();
    form.set("id", candidate.id);
    form.set("photo", file);
    if (!replace) form.set("add", "yes");
    if (await upload(form, replace ? "Photo principale remplacée." : "Photo ajoutée.")) {
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function removePhoto(key: string) {
    const form = new FormData();
    form.set("id", candidate.id);
    form.set("remove", key);
    void upload(form, "Photo retirée.");
  }

  return <details className="admin-list-item candidate-editor">
    <summary><Portrait candidate={candidate} /><span><strong>{candidate.region}</strong><small>{candidate.name}</small></span><ChevronDown size={19} /></summary>
    <form className="player-form candidate-form" key={candidate.name + "|" + candidate.region} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run({ type: "editCandidate", id: candidate.id, name: String(form.get("name")), region: String(form.get("region")) }, "Identité mise à jour.");
    }}>
      <label>Nom<input name="name" defaultValue={candidate.name} required maxLength={90} /></label>
      <label>Région<input name="region" defaultValue={candidate.region} required maxLength={90} /></label>
      <button type="submit" className="button secondary" disabled={busy}>Enregistrer</button>
    </form>
    <div className="portrait-editor">
      {photos.length > 0 && <ul className="portrait-editor-list">
        {photos.map((key, index) => <li key={key}>
          <a href={portraitUrl(key)} target="_blank" rel="noopener" aria-label={"Ouvrir la photo " + (index + 1) + " de " + candidate.name}>
            <Portrait candidate={candidate} photo={key} />
          </a>
          <span>{index === 0 ? "Photo principale" : "Photo " + (index + 1)}</span>
          <button type="button" className="icon-button danger" disabled={busy}
            aria-label={"Retirer la photo " + (index + 1) + " de " + candidate.name} onClick={() => removePhoto(key)}><Trash2 size={16} /></button>
        </li>)}
      </ul>}
      <label>Ajouter une photo <small>JPEG, PNG ou WebP · 3 Mio maximum</small>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </label>
      <div className="form-actions">
        <button type="button" className="button secondary" disabled={!file || busy} onClick={() => void savePhoto()}><Camera size={17} /> Ajouter à la galerie</button>
        {candidate.portrait && <button type="button" className="button secondary" disabled={!file || busy} onClick={() => void savePhoto(true)}>Remplacer la photo principale</button>}
      </div>
    </div>
  </details>;
}

function CandidateAdmin({ game, busy, run, upload }: { game: AdminGame; busy: boolean; run: Run; upload: Upload }) {
  const [search, setSearch] = useState("");
  const candidates = game.candidates.filter(({ name, region }) => searchKey(name + " " + region).includes(searchKey(search.trim())));
  return <section className="panel admin-panel">
    <div className="section-heading"><h2><Crown size={22} /> Les candidates</h2><span className="counter">{candidates.length}</span></div>
    <label>Rechercher une candidate<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom ou région" /></label>
    {candidates.length === 0 && <p>Aucune candidate trouvée.</p>}
    <div className="admin-list">{candidates.map((candidate) => <CandidateEditor key={candidate.id} candidate={candidate} busy={busy} run={run} upload={upload} />)}</div>
  </section>;
}

export function AdminClient({ demo }: { demo: boolean }) {
  const { data: game, error: network, accept, refresh } = usePolling<AdminGame>(api, 6000);
  const [tab, setTab] = useState<Tab>("Soirée");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState({ error: "", message: "" });
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  function notify(message: string, error = false) {
    setStatus(error ? { error: message, message: "" } : { error: "", message });
  }

  async function execute(request: () => Promise<AdminGame | null>, success = "") {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    notify("");
    try {
      accept(await request());
      notify(success);
      return true;
    } catch (error) {
      notify(errorText(error), true);
      void refresh();
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const run: Run = (action, success) => execute(() => send<AdminGame>(api, { ...action, round: game?.round }), success);
  const upload: Upload = (form, success) => execute(() => {
    form.set("round", game?.round ?? "");
    return requestJson<AdminGame>(api + "/portrait", { method: "POST", body: form });
  }, success);

  if (!game || network?.status === 401) return <main className="frame main-frame admin-login">
    <section className="panel admin-panel">
      <span className="section-icon"><LockKeyhole size={24} /></span>
      <h1>Administration</h1>
      <p>Entre le code pour préparer et piloter la soirée.</p>
      {demo && <p className="demo-note">Mode démo · code <code>demo-canape</code></p>}
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (await execute(() => send<AdminGame>(api, { type: "login", code }))) setCode("");
      }}>
        <label htmlFor="admin-code">Code administrateur</label>
        <input id="admin-code" type="password" required autoComplete="current-password" value={code} onChange={(event) => setCode(event.target.value)} />
        <button className="button primary full" type="submit" disabled={busy || !code}>{busy ? "Connexion…" : "Entrer"}</button>
      </form>
      <Feedback error={status.error || (network?.status !== 401 ? network?.message : "")} />
    </section>
  </main>;

  return <main className="frame main-frame admin">
    <div className="page-heading game-heading"><div><p className="event-date"><Settings2 size={17} /> RÉGIE DE LA SOIRÉE</p><h1>Administration</h1></div>
      <button className="button secondary" disabled={busy} onClick={() => void execute(async () => {
        await send(api, { type: "logout" });
        setTab("Soirée");
        return null;
      })}>Se déconnecter</button>
    </div>
    {demo && <p className="demo-note">Données de démonstration</p>}
    <div className="admin-tabs" role="group" aria-label="Sections de l’administration">
      {tabs.map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => { setTab(name); notify(""); }}>{name}</button>)}
    </div>
    <Feedback error={status.error || network?.message} message={status.message} />
    {tab === "Soirée" && <Evening key={game.round} game={game} busy={busy} run={run} />}
    {tab === "QR et classements" && <div className="admin-display">
      <GameDisplay game={{ ...publicGame(game, null), joinUrl: game.joinUrl }} />
      {(game.phase === "open" || game.phase === "locked") && <p>Le classement s’affichera après l’annonce des cinq finalistes.</p>}
    </div>}
    {tab === "Participants" && <Participants game={game} busy={busy} run={run} notify={notify} />}
    {tab === "Candidates" && <CandidateAdmin game={game} busy={busy} run={run} upload={upload} />}
  </main>;
}
