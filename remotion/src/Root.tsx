import React from "react";
import { Composition, staticFile } from "remotion";
import { Main } from "./Main";
import type { Edl } from "./types";

const empty: Edl = { fps: 60, duration: 10, voice: "", music: [], duck: [], shots: [], words: [], overlays: [], sfx: [] };

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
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
