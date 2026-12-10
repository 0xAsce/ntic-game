import { UIComponent } from "../UIComponent";
import { h } from "../dom";
import styles from "./EncounterProgress.module.css";

const AJOUN_COUNT = 10;

export interface EncounterProgressSource {
  readonly ajounsDefeated: number;
  readonly progressLabel: string;
}

export default class EncounterProgress extends UIComponent {
  constructor(source: EncounterProgressSource) {
    const fill = h("div", { className: styles.fill });
    const track = h("div", { className: styles.track }, fill);
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Ajoun opponents defeated");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", String(AJOUN_COUNT));
    const label = h("span", { className: styles.label });
    const value = h("span", { className: styles.value });
    const header = h("div", { className: styles.header }, label, value);

    super(h("div", { className: styles.panel }, header, track));

    this.bind(
      () => source.ajounsDefeated,
      (defeated) => {
        const progress = Math.max(0, Math.min(AJOUN_COUNT, defeated));
        fill.style.width = `${(progress / AJOUN_COUNT) * 100}%`;
        track.setAttribute("aria-valuenow", String(progress));
        value.textContent = `${progress} / ${AJOUN_COUNT}`;
      },
    );
    this.bind(
      () => source.progressLabel,
      (progressLabel) => {
        label.textContent = progressLabel;
      },
    );
  }
}
