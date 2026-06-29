import "./index.css";
import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { CompoundEffort } from "./CompoundEffort";
import { HabitLoop } from "./HabitLoop";
import { EisenhowerMatrix } from "./EisenhowerMatrix";
import { FiveSecondRule } from "./FiveSecondRule";
import { IndieStack } from "./IndieStack";
import { AutoStack } from "./AutoStack";
import { AutoGTM } from "./AutoGTM";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={MyComposition}
        durationInFrames={180}
        fps={30}
        width={1280}
        height={720}
      />
      <Composition
        id="CompoundEffort"
        component={CompoundEffort}
        durationInFrames={320}
        fps={30}
        width={1080}
        height={1080}
      />
      <Composition
        id="HabitLoop"
        component={HabitLoop}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="EisenhowerMatrix"
        component={EisenhowerMatrix}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FiveSecondRule"
        component={FiveSecondRule}
        durationInFrames={420}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="IndieStack"
        component={IndieStack}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1620}
      />
      <Composition
        id="AutoStack"
        component={AutoStack}
        durationInFrames={540}
        fps={30}
        width={1920}
        height={1200}
      />
      <Composition
        id="AutoGTM"
        component={AutoGTM}
        durationInFrames={780}
        fps={30}
        width={1920}
        height={1200}
      />
    </>
  );
};
