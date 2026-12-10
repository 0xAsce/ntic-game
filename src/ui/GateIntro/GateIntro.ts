import { UIComponent } from "../UIComponent";
import { h } from "../dom";
import styles from "./GateIntro.module.css";

export default class GateIntro extends UIComponent {
  constructor() {
    super(
      h(
        "div",
        { className: styles.prompt },
        h("strong", {}, "Université Constantine 2"),
        h("span", {}, "Walk through the gate to explore the campus"),
        h("span", { className: styles.controls }, "WASD to move"),
      ),
    );
  }
}
