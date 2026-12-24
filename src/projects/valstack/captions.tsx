import { Recording } from '../../ui/Recording';
import poster from './media/poster.webp';
import mp4 from './media/recording.mp4';
import webm from './media/recording.webm';

export function Introduction() {
  return (
    <>
      <h2>Val Stack</h2>
      <p>
        Stats for a five-person Valorant team. It starts as raw match files, collected automatically every
        three hours.
      </p>
      <p className="text-[14px]">Invented match data.</p>
    </>
  );
}

export function MapCaption() {
  return (
    <>
      <h3>The data finds its shape</h3>
      <p>Every kill comes with a time and a position. Put them back on a map and the round reappears.</p>
      <p className="text-[14px]">Invented players and map.</p>
    </>
  );
}

export function RoundCaption() {
  return (
    <>
      <h3>Scroll to play the round</h3>
      <p>Keep going to run the clock forward. Scroll back up and it rewinds.</p>
      <p className="text-[14px]">Invented players, map and round.</p>
    </>
  );
}

export function DashboardCaption() {
  return (
    <>
      <h3>Then it becomes a dashboard</h3>
      <p>Maps, rounds, teamplay and agents, all built from the same files.</p>
      <p className="text-[14px]">Recorded with made-up players, maps and numbers.</p>
    </>
  );
}

export function Dashboard() {
  return (
    <div data-anchor="dashboard" className="overflow-hidden rounded-[14px] bg-[#1b1f27]">
      <Recording
        className="aspect-[1408/992] w-full"
        mp4={mp4}
        webm={webm}
        poster={poster}
        label="Val Stack dashboard showing team statistics with made-up players, maps and numbers"
      />
    </div>
  );
}

export function PatternCaption() {
  return (
    <>
      <h3>The pattern that wasn't there</h3>
      <p>
        I searched 421 defence rounds for setups the team kept repeating. None held up to testing, so the
        dashboard says so.
      </p>
    </>
  );
}
