import { Crown, Sparkles, Star, Trophy } from "lucide-react";
import type { CSSProperties } from "react";
import type { PublicGame } from "@/lib/game";
import { favoriteCandidates } from "@/lib/presentation";
import { places } from "@/lib/roster";
import { Portrait } from "./shared";

const confetti = ["#f8d385", "#fc83db", "#c490ff", "#fff2c9", "#eb52ba"];

function Confetti() {
  return <div className="confetti" aria-hidden="true">
    {Array.from({ length: 42 }, (_, index) => <i key={index} style={{
      "--from": ((index * 31) % 100) + "%",
      "--twist": ((index * 41) % 720 - 360) + "deg",
      "--delay": ((index * 37) % 750) + "ms",
      "--drift": ((index * 113) % 330 - 165) + "px",
      "--tint": confetti[index % confetti.length],
    } as CSSProperties} />)}
  </div>;
}

export function Favorites({ game }: { game: PublicGame }) {
  const all = favoriteCandidates(game.predictions, game.candidates);
  const winners = favoriteCandidates(game.predictions, game.candidates, true);
  return (
    <section className="panel favorites-panel">
      <div className="section-heading"><h2><Star size={22} /> Les favorites du canapé</h2></div>
      {all.length ? <div className="favorites-grid">
        {[{ rows: all, title: "Les plus sélectionnées" }, { rows: winners, title: "Les plus citées gagnantes" }].map(({ rows, title }) => (
          <div key={title}><h3>{title}</h3><ol className="stat-list">
            {rows.slice(0, 5).map(({ candidate, count }) => (
              <li key={candidate.id}><Portrait candidate={candidate} /><strong>{candidate.region}</strong><span>{count} {count === 1 ? "vote" : "votes"}</span></li>
            ))}
          </ol></div>
        ))}
      </div> : <p>Aucun pronostic n’a été enregistré.</p>}
    </section>
  );
}

export function Results({ game, screen = false }: { game: PublicGame; screen?: boolean }) {
  const final = game.phase === "final";
  const provisional = game.phase === "finalists";
  const players = new Map(game.players.map((player) => [player.id, player]));
  const candidates = new Map(game.candidates.map((candidate) => [candidate.id, candidate]));
  const votes = new Map(game.predictions.map(({ playerId, picks }) => [playerId, picks]));

  return <div className="results">
    {final && <Confetti key={game.round} />}
    {final && game.ranking.length > 0 && (
      <section className="podium panel reveal">
        <div className="section-heading"><h2><Trophy size={24} /> Le podium du canapé</h2></div>
        <div className="podium-grid">
          {game.ranking.filter(({ rank }) => rank <= 3).map((entry) => {
            const player = players.get(entry.id);
            const tied = game.ranking.filter((other) => other.rank === entry.rank).length > 1;
            return <div key={entry.id} className={"podium-card podium-" + entry.rank}>
              <span className="podium-place">{entry.rank === 1 && <Crown size={18} />}{entry.rank === 1 ? "1ᵉʳ" : entry.rank + "ᵉ"}{tied && <span> · ex æquo</span>}</span>
              <span className="podium-avatar" aria-hidden="true">{player?.avatar}</span>
              <strong>{player?.name}</strong>
              <span className="score">{entry.points} <small>pts</small></span>
              {entry.rank === 1 && <small>Madame Irma du soir</small>}
            </div>;
          })}
        </div>
      </section>
    )}
    {game.official.length > 0 && (
      <section className="panel official-panel">
        <div className="section-heading"><h2><Crown size={22} /> {final ? "Le Top 5 officiel" : "Les cinq finalistes"}</h2></div>
        <ol className="official-grid">
          {game.official.map((id, i) => {
            const candidate = candidates.get(id);
            return candidate && <li key={id} className={final && i === 0 ? "official-winner" : ""}>
              <Portrait candidate={candidate} />
              {final && <small>{places[i]}</small>}<strong>{candidate.region}</strong><span>{candidate.name}</span>
            </li>;
          })}
        </ol>
      </section>
    )}
    {(final || provisional) && <section className="panel ranking-panel">
      <div className="section-heading"><h2><Sparkles size={22} /> {provisional ? "Classement provisoire" : "Classement complet"}</h2></div>
      {provisional && <p>Chaque finaliste trouvée rapporte 3 points. Les bonus seront ajoutés après la révélation.</p>}
      {game.ranking.length ? <ol className="ranking-list">
        {game.ranking.map((entry) => {
          const player = players.get(entry.id);
          const tied = game.ranking.filter((other) => other.rank === entry.rank).length > 1;
          return <li key={entry.id}>
            <span className="rank-number">{entry.rank}</span><span className="rank-avatar" aria-hidden="true">{player?.avatar}</span>
            <div className="rank-name"><strong>{player?.name}{tied && <small>ex æquo</small>}</strong>
              <span>{provisional ? entry.matches + (entry.matches === 1 ? " finaliste trouvée" : " finalistes trouvées") : entry.titles.join(" · ")}</span>
            </div>
            <span className="score">{entry.points} <small>pts</small></span>
          </li>;
        })}
      </ol> : <p>Aucun pronostic à classer.</p>}
    </section>}
    {!final && <Favorites game={game} />}
    {!screen && <section className="panel all-votes">
      <div className="section-heading"><h2>Les pronostics du jury</h2></div>
      {game.players.length ? game.players.map((player) => {
        const picks = votes.get(player.id);
        return <details key={player.id}>
          <summary><strong>{player.avatar} {player.name}</strong><span>{picks ? "Voir le Top 5" : "Aucun pronostic"}</span></summary>
          {picks && <ol className="vote-details">{picks.map((id, i) => <li key={id}><span>{places[i]}</span><strong>{candidates.get(id)?.region}</strong></li>)}</ol>}
        </details>;
      }) : <p>Aucun participant pour le moment.</p>}
    </section>}
  </div>;
}
