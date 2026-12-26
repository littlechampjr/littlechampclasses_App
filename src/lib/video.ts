import { router } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";

export type Video = {
  title: string;
  url: string;
  /** Set for Fun Zone videos, so their views are counted. */
  funVideoId?: string;
  /** Quick Bites are filmed upright. */
  vertical?: boolean;
  subtitle?: string;
};

/** Handed over here, not in the route: the router decodes parameters, which breaks links containing "%". */
let selected: Video | null = null;
export const selectedVideo = () => selected;

/** Video files play in the app; YouTube and similar pages open in the browser. */
export function openVideo(video: Video) {
  if (/\.(mp4|m3u8|mov|webm)(\?|$)/i.test(video.url)) {
    selected = video;
    router.push("/video");
  } else void openBrowserAsync(video.url);
}
