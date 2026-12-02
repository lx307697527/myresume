import React from "react";
import { Composition, Still, registerRoot } from "remotion";
import { Card, Film } from "./Film";
import { GateFilm } from "./GateFilm";
import { TOTAL } from "./data";
import { GATE_TOTAL } from "./gate-data";
import { FPS } from "./theme";

const Root: React.FC = () => (
  <>
    <Composition id="AllyOSFilm" component={Film} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
    <Composition id="GateFilm" component={GateFilm} durationInFrames={GATE_TOTAL} fps={FPS} width={1080} height={1920} />
    <Still id="OgCard" component={Card} width={1200} height={630} />
  </>
);

registerRoot(Root);
