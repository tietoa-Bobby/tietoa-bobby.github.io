import { useEffect, useRef, useState } from 'react';

interface RecordingProps {
  mp4?: string;
  webm?: string;
  poster: string;
  /** What the recording shows, for people who can't see it. */
  label: string;
  className?: string;
}

/** A silent looped recording that plays only while it is on screen. If it can't load, the poster stays. */
export function Recording({ mp4, webm, poster, label, className = '' }: RecordingProps) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(!mp4 && !webm);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    // React leaves `muted` out of prerendered HTML, and browsers only autoplay muted video.
    el.muted = true;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = () => {
      if (reduced.matches) el.pause();
    };
    const observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) el.pause();
      else if (!stopped.current && !reduced.matches) play(el);
    });

    observer.observe(el);
    reduced.addEventListener('change', onMotionChange);
    return () => {
      observer.disconnect();
      reduced.removeEventListener('change', onMotionChange);
    };
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    stopped.current = !el.paused;
    if (el.paused) play(el);
    else el.pause();
  };

  return (
    <div className={`relative ${className}`}>
      <video
        ref={video}
        className="h-full w-full object-cover"
        aria-label={label}
        poster={poster}
        preload="none"
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={({ target, currentTarget }) => {
          // A source that fails hands over to the next one, so only the last matters.
          if (target === currentTarget || target === currentTarget.lastElementChild) setFailed(true);
        }}
      >
        {webm && <source src={webm} type="video/webm" />}
        {mp4 && <source src={mp4} type="video/mp4" />}
      </video>
      {!failed && (
        <button
          type="button"
          onClick={toggle}
          aria-label={`${playing ? 'Pause' : 'Play'} recording: ${label}`}
          className="absolute bottom-[12px] right-[12px] grid h-[44px] w-[44px] place-items-center rounded-full border-2 border-page bg-ink text-page"
        >
          <svg viewBox="0 0 16 16" className="h-[16px] w-[16px] fill-current" aria-hidden="true">
            <path d={playing ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z'} />
          </svg>
        </button>
      )}
    </div>
  );
}

/** The browser may refuse to play, or be interrupted. The button then still says Play. */
function play(video: HTMLVideoElement) {
  video.play().catch(() => {});
}
