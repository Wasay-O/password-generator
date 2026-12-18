// Node 18 adapter. Browser code imports the same implementation directly.
import { webcrypto } from "node:crypto";
import * as core from "./generator-core.js";

export * from "./generator-core.js";
export const defaultFill = (buf) => webcrypto.getRandomValues(buf);
export const randomInt = (max, fill = defaultFill) => core.randomInt(max, fill);
export const shuffle = (arr, fill = defaultFill) => core.shuffle(arr, fill);
export const generate = (options, fill = defaultFill) => core.generate(options, fill);
