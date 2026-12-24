export const Intro = () => (
  <>
    <h2>Equidistant</h2>
    <p>A daily word game. You get two words and five tries to find one word that connects them both.</p>
  </>
);

export const FirstGuesses = () => (
  <>
    <h3>Every guess gets a place</h3>
    <p>
      Higher means a stronger connection. Left or right shows which word it leans towards. <i>Love</i> and{' '}
      <i>hart</i> sit too close to Heart. <i>Beat</i> is nearly there.
    </p>
  </>
);

export const Rhythm = () => (
  <>
    <h3>Then one lands</h3>
    <p>
      <i>Rhythm</i> belongs to a clock as much as a heart. It scores 97 out of 100, enough to count as
      Equidistant.
    </p>
  </>
);

export const Cloud = () => (
  <>
    <h3>How does it know?</h3>
    <p>
      A language model measures how close each word sits to both sides, then ranks your guess against about 15,000
      common words. Only a few reach the top.
    </p>
  </>
);

export const Game = () => (
  <>
    <h3>The finished game</h3>
    <p>The scoring runs on the server, so answers never reach the browser.</p>
    <p className="text-[14px]">Recorded with the game's sample puzzle.</p>
  </>
);
