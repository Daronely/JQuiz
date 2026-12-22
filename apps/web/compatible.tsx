// Alternate entry point for older engines. All screens and API logic are shared.
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.has-own";
import "core-js/modules/es.string.replace-all";
import "core-js/modules/es.promise.all-settled";
import { createRoot } from "react-dom/client";
import Page from "./app/page";

createRoot(document.getElementById("jq-root")!).render(<Page />);
