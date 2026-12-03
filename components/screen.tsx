"use client";

import { Crown, Maximize, Minimize, TicketCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { PublicGame } from "@/lib/game";
import { usePolling } from "@/lib/client";
import { Results } from "./results";
import { Feedback, QR, Status } from "./shared";

export function GameDisplay({ game }: { game: PublicGame }) {
  return <>
    <section className="panel screen-overview">
      <div><Status phase={game.phase} />
        <h2>{game.phase === "open" ? "Scanne pour rejoindre le jeu" : game.phase === "locked" ? "Les jeux sont faits !" : game.phase === "finalists" ? "Les finalistes sont là !" : "Le verdict est tombé !"}</h2>
        <div className="screen-stats">
          <div><Users size={26} /><strong>{game.players.length}</strong><span>{game.players.length === 1 ? "participant" : "participants"}</span></div>
          <div><TicketCheck size={26} /><strong>{game.completed}</strong><span>{game.completed === 1 ? "pronostic terminé" : "pronostics terminés"}</span></div>
        </div>
      </div>
      <QR url={game.joinUrl} />
    </section>
    {game.phase !== "open" && <Results game={game} screen />}
  </>;
}

export function Screen() {
  const { data: game, error, refresh } = usePolling<PublicGame>("/api/game?screen=1", 3500);
  const [available, setAvailable] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setAvailable(Boolean(document.fullscreenEnabled));
    const change = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);

  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setNotice("");
    } catch {
      setNotice("Le plein écran est indisponible dans ce navigateur.");
    }
  }

  return <main className="frame main-frame screen">
    <div className="page-heading screen-heading">
      <div><p className="event-date"><Crown size={19} /> MISS FRANCE 2027</p><h1>Le Grand Jury<br /><em>du Canapé</em></h1></div>
      {available && <button className="button secondary" onClick={() => void toggle()}>
        {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}{fullscreen ? "Quitter le plein écran" : "Plein écran"}
      </button>}
    </div>
    <Feedback error={notice || error?.message} />
    {game ? <GameDisplay game={game} /> : <section className="panel loading-panel">
      {error ? <button className="button secondary" onClick={() => void refresh()}>Réessayer</button> : <p role="status">Le jury s’installe…</p>}
    </section>}
  </main>;
}
