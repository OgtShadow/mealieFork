import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { loadMessages } from "../i18n/i18n.js";

// Mantine asks for these, and jsdom does not have them
window.matchMedia = query => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

await loadMessages();
afterEach(cleanup);
