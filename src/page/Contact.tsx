import { site } from '../content/site';
import { contact } from './scenes';

export function Contact() {
  return (
    <section
      id="contact"
      tabIndex={-1}
      data-chapter="contact"
      className="flex min-h-[100svh] flex-col justify-center px-[max(5vw,20px)] pb-[40px] pt-[100px]"
    >
      <h2
        data-scene={contact.id}
        data-anchor="heading"
        className="self-start text-[clamp(50px,10vw,150px)] tracking-[-.035em]"
      >
        {site.contactHeading}
      </h2>
      <div className="mt-[clamp(50px,9vh,90px)] flex flex-wrap gap-x-[34px] gap-y-[4px] text-[clamp(20px,2.2vw,28px)]">
        {site.links.map(({ label, href }) => (
          <a key={label} href={href} className="leading-[48px]">
            {label}
          </a>
        ))}
      </div>
    </section>
  );
}
