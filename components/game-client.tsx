"use client";

import { ArrowDown, Camera, Check, ChevronDown, Crown, LockKeyhole, Search, Sparkles, Trophy, Users } from "lucide-react";
import Image from "next/image";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import type { PublicGame } from "@/lib/game";
import { errorText, RequestError, send, usePolling } from "@/lib/client";
import { candidatePortraits } from "@/lib/presentation";
import { jokes, searchKey } from "@/lib/roster";
import { Results } from "./results";
import { Feedback, PickSlots, Portrait, PortraitGallery, Status } from "./shared";

const endpoint = "/api/game";
type Draft = { round: string; playerId: string; revision: string | null; picks: string[] };

function Hero({ phase }: { phase: PublicGame["phase"] | undefined }) {
  return (
    <section className="hero">
      <div className="hero-art"><Image src="/couronne.webp" alt="" fill sizes="(max-width: 640px) 100vw, 640px" preload /></div>
      <div className="hero-content">
        <p className="event-date"><Sparkles size={15} /> MISS FRANCE 2027 <span /> 12 DÉCEMBRE 2026</p>
        <h1>Le Grand Jury<br /><em>du Canapé</em></h1>
        <p className="hero-description">Cinq places à deviner, une couronne à décerner. À toi de composer ton Top 5.</p>
        {phase && <Status phase={phase} />}
      </div>
    </section>
  );
}

function Join({ game, busy, onJoin }: { game: PublicGame; busy: boolean; onJoin: (id: string) => void }) {
  const [chosen, choose] = useState("");
  const [invited, setInvited] = useState("");
  useEffect(() => {
    setInvited(new URLSearchParams(window.location.search).get("joueur") ?? "");
  }, []);
  const choice = chosen || (game.players.some(({ id }) => id === invited) ? invited : "");
  return (
    <div className="welcome-grid" id="jouer">
      <section className="panel join-panel">
        <span className="section-icon"><Users size={23} /></span>
        <h2>À toi de jouer !</h2>
        <p>Retrouve ton pseudo pour composer ton pronostic.</p>
        {game.players.length > 0 ? (
          <form onSubmit={(event) => { event.preventDefault(); if (choice) onJoin(choice); }}>
            <label htmlFor="player-select">Ton pseudo</label>
            <div className="select-wrap">
              <select id="player-select" value={choice} onChange={(event) => {
                choose(event.target.value);
                setInvited("");
              }}>
                <option value="">Choisis ton pseudo</option>
                {game.players.map(({ avatar, id, name }) => <option key={id} value={id}>{avatar} {name}</option>)}
              </select>
              <ChevronDown size={18} aria-hidden="true" />
            </div>
            <button className="button primary" type="submit" disabled={busy || !choice}>C’est parti ! <Sparkles size={17} /></button>
          </form>
        ) : <p className="feedback">Les pseudos apparaîtront ici après leur ajout par l’organisateur.</p>}
      </section>
      <section className="panel rules-panel">
        <h2>Le jeu en 3 étapes</h2>
        <ol>
          <li><span><Crown size={21} /></span><div><strong>Compose ton Top 5</strong><p>Choisis la gagnante et ses quatre dauphines.</p></div></li>
          <li><span><LockKeyhole size={20} /></span><div><strong>Valide ton pronostic</strong><p>Tu peux le modifier jusqu’à la clôture.</p></div></li>
          <li><span><Trophy size={21} /></span><div><strong>Découvre le classement</strong><p>Jusqu’à 33 points et des titres à décerner.</p></div></li>
        </ol>
      </section>
    </div>
  );
}

export function GameClient() {
  const { data: game, error: network, refresh, accept } = usePolling<PublicGame>(endpoint);
  const [search, setSearch] = useState("");
  const [galleryId, setGalleryId] = useState<string | null>(null);
  const query = useDeferredValue(searchKey(search.trim()));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const player = game?.currentPlayer;
  const local = draft && draft.round === game?.round && draft.playerId === player?.id ? draft : null;
  const picks = local?.picks ?? game?.ownPrediction?.picks ?? [];
  const choices = game?.candidates.filter((candidate) => searchKey(candidate.region + " " + candidate.name).includes(query)) ?? [];
  const gallery = game?.candidates.find((candidate) => candidate.id === galleryId && candidatePortraits(candidate).length > 0);

  function edit(next: string[]) {
    if (!game || !player || inFlight.current) return;
    setDraft({ round: game.round, playerId: player.id, revision: local ? local.revision : game.ownPrediction?.revision ?? null, picks: next });
    setMessage("");
    setError("");
  }

  async function action(body: unknown, success?: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      accept(await send<PublicGame>(endpoint, body));
      setDraft(null);
      setGalleryId(null);
      setSearch("");
      if (success) setMessage(success);
      if (body && typeof body === "object" && "type" in body && body.type === "leave") {
        const url = new URL(window.location.href);
        url.searchParams.delete("joueur");
        window.history.replaceState(null, "", url);
      }
    } catch (error) {
      setError(errorText(error));
      if (error instanceof RequestError && error.status === 409) void refresh();
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  if (!game) return (
    <main className="frame main-frame">
      <Hero phase={undefined} />
      <div className="panel loading-panel">
        {network ? <><Feedback error={network.message} /><button className="button secondary" onClick={() => void refresh()}>Réessayer</button></>
          : <p role="status">Le jury s’installe…</p>}
      </div>
    </main>
  );

  if (game.phase !== "open") return (
    <main className="frame main-frame">
      <div className="page-heading">
        <Status phase={game.phase} />
        <h1>{game.phase === "locked" ? "Les jeux sont faits !" : game.phase === "finalists" ? "Les finalistes" : "Le grand classement"}</h1>
      </div>
      <Feedback error={network ? "Connexion interrompue. Le jeu se reconnecte automatiquement." : null} />
      <Results game={game} />
    </main>
  );

  if (!player) return (
    <main className="frame main-frame">
      <Hero phase={game.phase} />
      <Feedback error={error || network?.message} />
      <Join game={game} busy={busy} onJoin={(id) => void action({ type: "join", playerId: id })} />
    </main>
  );

  const saved = game.ownPrediction && !local;
  const stale = Boolean(local && local.revision !== (game.ownPrediction?.revision ?? null));
  return (
    <main className="frame main-frame">
      <div className="page-heading game-heading">
        <div><Status phase={game.phase} /><h1>Ton Top 5</h1><p>{player.avatar} {player.name}</p></div>
        <button className="button secondary" disabled={busy} onClick={() => void action({ type: "leave" })}>Changer de pseudo</button>
      </div>
      <div className="ballot-grid">
        <aside className="panel ballot-panel" id="pronostic">
          <div className="section-heading"><h2><Crown size={22} /> Ton pronostic</h2><span className="counter">{picks.length}/5</span></div>
          <PickSlots picks={picks} candidates={game.candidates} onChange={edit} locked={busy} />
          <Feedback error={error || (stale ? "Une version plus récente est enregistrée sur un autre appareil." : network?.message)} message={message || (saved ? "Pronostic enregistré. Tu peux encore le modifier." : "")} />
          {stale && <button className="button secondary" onClick={() => { setDraft(null); setError(""); }}>Charger le pronostic enregistré</button>}
          <button className="button primary full" type="button" disabled={busy || picks.length !== 5 || stale || Boolean(saved)} onClick={() => {
            const joke = jokes[Math.floor(Math.random() * jokes.length)];
            void action({ type: "save", round: game.round, revision: local ? local.revision : game.ownPrediction?.revision ?? null, picks },
              "Ton destin est scellé... enfin, jusqu’à ce que tu changes d’avis ! " + joke);
          }}>{saved ? "Pronostic validé" : busy ? "Enregistrement…" : "Valider mon Top 5"} {saved ? <Check size={19} /> : <Sparkles size={18} />}</button>
          <a className="mobile-jump" href="#candidates">Voir les candidates <ArrowDown size={15} /></a>
        </aside>
        <section className="candidate-section" id="candidates">
          <div className="section-heading"><h2>Les candidates</h2><span className="counter">{choices.length}</span></div>
          <label className="search"><Search size={19} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un nom ou une région" aria-label="Rechercher une candidate" /></label>
          {choices.length === 0 && <p className="feedback">Aucune candidate ne correspond à cette recherche.</p>}
          <div className="candidate-grid">
            {choices.map((candidate) => {
              const rank = picks.indexOf(candidate.id);
              const photoCount = candidatePortraits(candidate).length;
              return (
                <article className="candidate-tile" key={candidate.id}>
                  <button className={"candidate-card" + (rank >= 0 ? " picked" : "")}
                    type="button" disabled={busy || rank >= 0 || picks.length >= 5} onClick={() => edit([...picks, candidate.id])}
                    aria-label={candidate.region + " — " + candidate.name + (rank >= 0 ? ", place " + (rank + 1) : "")}>
                    <Portrait candidate={candidate} />
                    {rank >= 0 && <span className="candidate-rank" aria-hidden="true">{rank + 1}</span>}
                    <span className="candidate-label"><strong>{candidate.region}</strong><span>{candidate.name}</span></span>
                  </button>
                  {photoCount > 0 && <button className="candidate-photos" type="button" aria-haspopup="dialog"
                    aria-label={"Voir les photos de " + candidate.name} onClick={() => setGalleryId(candidate.id)}>
                    <Camera size={17} aria-hidden="true" /> {photoCount}
                  </button>}
                </article>
              );
            })}
          </div>
        </section>
      </div>
      {gallery && <PortraitGallery key={gallery.id} candidate={gallery} onClose={() => setGalleryId(null)} />}
      {picks.length > 0 && <a className="mobile-return" href="#pronostic"><Crown size={17} /> Mon Top 5 · {picks.length}/5</a>}
    </main>
  );
}
