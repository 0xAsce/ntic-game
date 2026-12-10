import { UIComponent } from "../UIComponent";
import { h } from "../dom";
import styles from "./ToolLoadout.module.css";

export interface ToolLoadoutSource {
  readonly toolLoadout: string;
  readonly selectedToolName: string;
}

export default class ToolLoadout extends UIComponent {
  constructor(source: ToolLoadoutSource) {
    const tools = h("div", { className: styles.tools });
    const selected = h("div", { className: styles.selected });
    super(
      h(
        "div",
        { className: styles.panel },
        h("div", { className: styles.title }, "Weapons"),
        tools,
        selected,
        h("div", { className: styles.hint }, "J to attack"),
      ),
    );

    this.bind(
      () => source.toolLoadout,
      (loadout) => {
        tools.textContent = loadout;
      },
    );
    this.bind(
      () => source.selectedToolName,
      (name) => {
        selected.textContent = `Selected: ${name}`;
      },
    );
  }
}
