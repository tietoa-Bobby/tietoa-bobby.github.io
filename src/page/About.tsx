import { site } from '../content/site';
import { about } from './scenes';

export function About() {
  return (
    <section
      id="about"
      tabIndex={-1}
      data-chapter="about"
      className="grid min-h-[110svh] items-center px-[max(5vw,20px)]"
    >
      <div data-scene={about.id} className="ml-[34px] max-w-[34em] wide:ml-[44vw]">
        <h2>About</h2>
        {site.about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
