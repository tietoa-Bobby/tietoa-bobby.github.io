import { site } from '../content/site';
import { hero } from './scenes';

export function Hero() {
  return (
    <section
      id="hero"
      tabIndex={-1}
      data-chapter="hero"
      data-scene={hero.id}
      className="min-h-[100svh] px-[max(5vw,20px)] pt-[17svh]"
    >
      <h1
        data-anchor="name"
        className="inline-block text-[clamp(50px,11.2vw,176px)] leading-[.95] tracking-[-.035em]"
      >
        {site.name}
      </h1>
      <p className="mt-[clamp(40px,7vh,76px)] max-w-[23em] wide:max-w-[min(23em,52vw)] text-[clamp(19px,1.9vw,25px)] leading-[1.4]">
        {site.intro}
      </p>
      <p className="mt-[14px] max-w-[23em] wide:max-w-[min(23em,52vw)] text-[16px] leading-[1.4]">{site.status}</p>
    </section>
  );
}
