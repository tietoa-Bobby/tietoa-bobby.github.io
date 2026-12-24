import type { Showcase as Project, Step } from '../engine/types';

interface ShowcaseProps {
  showcase: Project;
  /** The project after this one, if there is one. */
  next: Project | undefined;
  redraw(): void;
}

export function Showcase({ showcase, next, redraw }: ShowcaseProps) {
  const { slug, title, steps } = showcase;
  const skip = next ? { href: `#${next.slug}`, name: next.title } : { href: '#contact', name: 'contact' };

  return (
    <section data-chapter={slug} aria-label={title} className="relative">
      {steps.map((step, i) => (
        <StepSection key={step.scene.id} step={step} id={i === 0 ? slug : undefined} redraw={redraw}>
          {i === 0 && (
            <a href={skip.href} className="mt-[14px] inline-block text-[15px] leading-[44px]">
              Skip to {skip.name}
            </a>
          )}
        </StepSection>
      ))}
    </section>
  );
}

interface StepSectionProps {
  step: Step;
  /** The link target, on a project's first step only. */
  id: string | undefined;
  redraw(): void;
  children: React.ReactNode;
}

function StepSection({ step, id, redraw, children }: StepSectionProps) {
  const { scene, Caption, Media, length } = step;
  const style = length ? { minHeight: `${length * 100}svh` } : undefined;

  if (Media) {
    return (
      <div
        style={style}
        className="grid min-h-[135svh] grid-cols-[minmax(0,1fr)] content-center items-center gap-[34px] px-[max(5vw,20px)] py-[90px] wide:grid-cols-[minmax(0,30vw)_minmax(0,1fr)] wide:content-normal wide:gap-[5vw] wide:py-0"
      >
        <div>
          <Caption redraw={redraw} />
          {children}
        </div>
        <div data-scene={scene.id} className="relative grid wide:static">
          {id && <LinkTarget id={id} className="scroll-mt-[50svh]" />}
          <Media />
        </div>
      </div>
    );
  }

  return (
    <div
      style={style}
      className="flex min-h-[125svh] items-end px-[max(5vw,20px)] wide:min-h-[135svh] wide:items-center"
    >
      <div
        data-scene={scene.id}
        data-caption
        className="relative w-full pb-[4svh] wide:static wide:w-[min(30vw,430px)] wide:pb-0"
      >
        {id && <LinkTarget id={id} className="scroll-mt-[76svh]" />}
        <Caption redraw={redraw} />
        {children}
      </div>
    </div>
  );
}

/**
 * Where a project's links land. On compact screens it marks the middle of the first scene's
 * element, and its scroll margin puts that where the scene settles. On wide screens nothing
 * between it and the project is positioned, so it marks the top of the project.
 *
 * It isn't focusable: the engine keeps a caption with focus inside it from fading. Browsers
 * carry on tabbing from a link's target either way.
 */
function LinkTarget({ id, className }: { id: string; className: string }) {
  return <span id={id} className={`absolute left-0 top-1/2 wide:top-0 wide:scroll-mt-0 ${className}`} />;
}
