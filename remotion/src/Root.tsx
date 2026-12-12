import React from "react";
import { Composition, staticFile } from "remotion";
import { Main } from "./Main";
import { Film } from "./film/Film";
import type { FilmEdl } from "./film/types";
import type { Edl } from "./types";

// "film" edits (cops video onwards) use the motion-lab package; older edits keep the old renderer
const Switch: React.FC<{ edl: Edl; audioOnly?: boolean }> = ({ edl, audioOnly }) =>
  (edl as unknown as FilmEdl).kind === "film" ? <Film edl={edl as unknown as FilmEdl} audioOnly={audioOnly} /> : <Main edl={edl} audioOnly={audioOnly} />;

const empty: Edl = { fps: 60, duration: 10, voice: "", music: [], duck: [], shots: [], words: [], overlays: [], sfx: [] };

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Switch}
    width={1920}
    height={1080}
    fps={60}
    durationInFrames={600}
    defaultProps={{ edl: empty, audioOnly: false }}
    calculateMetadata={async ({ props }) => {
      const edl: Edl = await fetch(staticFile("edl.json")).then((r) => r.json());
      return {
        fps: edl.fps,
        durationInFrames: Math.ceil(edl.duration * edl.fps),
        props: { ...props, edl },
      };
    }}
  />
);
