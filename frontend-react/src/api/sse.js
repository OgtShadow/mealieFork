import { SSE as ServerEvents } from "sse.js/lib/sse.js";

/** The copied API client opens streams without axios, so the path that the app runs under is added here. */
export class SSE extends ServerEvents {
  constructor(url, options) {
    super(import.meta.env.BASE_URL + url.replace(/^\//, ""), options);
  }
}
