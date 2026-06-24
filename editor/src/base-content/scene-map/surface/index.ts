import type { StyleCatalogGroup } from "../../../shared/schema/style-catalog.js";
import { grass01 } from "./grass/grass-01.js";
import { grass02 } from "./grass/grass-02.js";
import { grass03 } from "./grass/grass-03.js";
import { mud01 } from "./mud/mud-01.js";
import { mud02 } from "./mud/mud-02.js";
import { mud03 } from "./mud/mud-03.js";
import { rock01 } from "./rock/rock-01.js";
import { rock02 } from "./rock/rock-02.js";
import { rock03 } from "./rock/rock-03.js";

export const surfaceCatalog: StyleCatalogGroup[] = [
  {
    id: "mud",
    label: "泥地",
    items: [mud01, mud02, mud03],
  },
  {
    id: "grass",
    label: "草地",
    items: [grass01, grass02, grass03],
  },
  {
    id: "rock",
    label: "岩石地面",
    items: [rock01, rock02, rock03],
  },
];
