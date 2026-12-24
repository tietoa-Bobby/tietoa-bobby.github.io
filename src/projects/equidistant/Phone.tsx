import { Recording } from '../../ui/Recording';
import poster from './media/poster.webp';
import mp4 from './media/recording.mp4';
import webm from './media/recording.webm';

/** The recording in the shape of a phone, which the last scene frames. */
export const Phone = () => (
  <div
    data-anchor="phone"
    className="[@media(max-height:500px)]:h-[64svh] [@media(max-height:500px)]:w-[33svh] h-[min(600px,74svh)] w-[min(310px,78vw)] justify-self-center overflow-hidden rounded-[34px] bg-[#f7f5ef]"
  >
    <Recording
      mp4={mp4}
      webm={webm}
      poster={poster}
      label="Equidistant being played with the words Clock and Heart"
      className="h-full"
    />
  </div>
);
