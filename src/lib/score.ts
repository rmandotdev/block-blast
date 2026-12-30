import { GameSession } from "block-blast";
import * as storage from "./storage";
import { BLOCK_COLORS } from "./config";

export const session = new GameSession(storage, BLOCK_COLORS.length);
