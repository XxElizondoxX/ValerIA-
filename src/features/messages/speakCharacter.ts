import { wait } from "@/utils/wait";
import { synthesizeVoice } from "../elevenlabs/elevenlabs";
import { Viewer } from "../vrmViewer/viewer";
import { Screenplay } from "./messages";
import { Talk } from "./messages";
import { ElevenLabsParam } from "../constants/elevenLabsParam";

const createSpeakCharacter = () => {
  let lastTime = 0;
  let prevFetchPromise: Promise<unknown> = Promise.resolve();
  let prevSpeakPromise: Promise<unknown> = Promise.resolve();

  return (
    screenplay: Screenplay,
    elevenLabsKey: string,
    elevenLabsParam: ElevenLabsParam,
    viewer: Viewer,
    onStart?: () => void,
    onComplete?: () => void
  ) => {
    const fetchPromise = prevFetchPromise.then(async () => {
      const now = Date.now();
      if (now - lastTime < 1000) {
        await wait(1000 - (now - lastTime));
      }

      // if elevenLabsKey is not set, do not fetch audio
      if (!elevenLabsKey || elevenLabsKey.trim() == "") {
        console.log("elevenLabsKey is not set");
        return null;
      }

      const buffer = await fetchAudio(
  screenplay.talk,
  elevenLabsKey,
  elevenLabsParam
).catch((error) => {
  console.error("Error ElevenLabs:", error);
  return null;
});
      lastTime = Date.now();
      return buffer;
    });

    const safeFetch = fetchPromise.catch((error) => {
      console.error("Voice synthesis failed", error);
      return null;
    });
    prevFetchPromise = safeFetch;
    const playback = Promise.all([safeFetch, prevSpeakPromise]).then(async ([audioBuffer]) => {
      if (audioBuffer) onStart?.();
      try {
        await viewer.model?.speak(audioBuffer, screenplay);
      } finally {
        onComplete?.();
      }
    });
    prevSpeakPromise = playback.catch((error) => console.error("Playback failed", error));
    return playback;
  };
}

export const speakCharacter = createSpeakCharacter();

export const fetchAudio = async (
  talk: Talk, 
  elevenLabsKey: string,
  elevenLabsParam: ElevenLabsParam,
  ): Promise<ArrayBuffer> => {
  const ttsVoice = await synthesizeVoice(
    talk.message,
    talk.speakerX,
    talk.speakerY,
    talk.style,
    elevenLabsKey,
    elevenLabsParam
  );
  const url = ttsVoice.audio;

  if (url == null) {
    throw new Error("Something went wrong");
  }

  const resAudio = await fetch(url);
  if (!resAudio.ok) throw new Error(`Audio HTTP ${resAudio.status}`);
  const buffer = await resAudio.arrayBuffer();
  return buffer;
};
