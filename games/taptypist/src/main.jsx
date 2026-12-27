import { render } from "preact";
import { App } from "./App.jsx";
import "../css/style.css";

render(<App />, document.getElementById("app"));

/** Без контекстного меню: долгое нажатие на клавиши не должно мешать набору. */
document.addEventListener("contextmenu", (e) => e.preventDefault());
