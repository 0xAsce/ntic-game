import { Color, Fog, Vector3 } from "three";
import { Engine } from "./Engine";
import Campus, {
  CAMPUS_MAIN_BUILDING_ENTRANCE,
} from "./entities/World/Campus";
import FootDust from "./particles/FootDust/FootDust";
import WindStreaks from "./entities/WindStreaks/WindStreaks";
import LoaderManager from "./LoaderManager";
import Player from "./entities/Player/Player";
import FollowCamera from "./entities/FollowCamera";
import InputManager from "./InputManager";
import PhysicsManager from "./PhysicsManager";
import InteractionManager from "./interaction/InteractionManager";
import PhysicsDebug from "./entities/PhysicsDebug";
import DebugManager from "./DebugManager";
import Sun from "./entities/Sun";
import DayNightCycle from "./entities/DayNightCycle/DayNightCycle";
import AudioManager from "./AudioManager";
import UIManager from "./UIManager";
import { COLORS } from "./colors";
import UniversityGate from "./entities/UniversityGate";
import CampusEncounter from "./entities/Chaser/CampusEncounter";
import GateIntro from "./ui/GateIntro/GateIntro";
import InteractionPrompt from "./ui/InteractionPrompt/InteractionPrompt";
import HealthBar from "./ui/HealthBar/HealthBar";
import ToolLoadout from "./ui/ToolLoadout/ToolLoadout";
import MobileControls from "./ui/MobileControls/MobileControls";

const canvas = document.querySelector<HTMLCanvasElement>("#canvas");
if (!canvas) throw new Error("Canvas #canvas not found");
const uiRoot = document.querySelector<HTMLElement>("#ui");
if (!uiRoot) throw new Error("UI root #ui not found");

await LoaderManager.loadAll((loaded, total) => {
  console.log(`Loading assets: ${loaded}/${total}`);
});

await PhysicsManager.init();
InputManager.init();
AudioManager.init();
UIManager.init(uiRoot);

const engine = new Engine({ canvas });
const player = engine.entities.add(new Player(new Vector3(0, 0, 0)));
UIManager.add(new MobileControls(player), "bottomRight");
engine.entities.add(new Campus());
engine.particles.add(new FootDust(player));
engine.entities.add(
  new FollowCamera(engine.camera, player.object, {
    offset: { x: 0, y: 8, z: 10 },
    lookAtOffset: { x: 0, y: 5, z: -4 },
  }),
);
// Added after the camera, so it reads the position the camera reached this frame
engine.entities.add(new WindStreaks(engine.camera));
if (DebugManager.isEnabled) {
  engine.entities.add(new PhysicsDebug());
}

// The follow camera trails the player along +Z, so shift the shadow frustum forward along -Z
const sun = engine.entities.add(
  new Sun(player.object, {
    focusOffset: { x: 0, y: 0, z: -8 },
    shadowSize: 30,
  }),
);
// Soften the campus perimeter and distant buildings
const sky = new Color(COLORS.sky);
const fog = new Fog(COLORS.sky, 50, 60);
engine.scene.background = sky;
engine.scene.fog = fog;
// Also owns the sky/ground fill light, so faces the sun does not reach are not pitch black
const dayNightCycle = new DayNightCycle(sun.light, sky, fog);
engine.entities.add(dayNightCycle);
const gateIntro = UIManager.add(new GateIntro(), "bottomLeft");
engine.entities.add(
  new UniversityGate(player, () => {
    UIManager.remove(gateIntro);
    InteractionManager.init(player);
    UIManager.add(
      new InteractionPrompt(InteractionManager, engine.camera),
      "world",
    );
    UIManager.add(new HealthBar(player), "topLeft");
    UIManager.add(new ToolLoadout(player), "bottomLeft");
    engine.entities.add(
      new CampusEncounter(
        engine.entities,
        player,
        engine.camera,
        CAMPUS_MAIN_BUILDING_ENTRANCE,
      ),
    );
  }),
);

engine.start();
import.meta.hot?.dispose(() => {
  engine.dispose();
  InteractionManager.dispose();
  InputManager.dispose();
  PhysicsManager.dispose();
  AudioManager.dispose();
  UIManager.dispose();
  DebugManager.dispose();
});
