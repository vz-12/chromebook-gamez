/* ===========================================================================
   ONCE AN ISOLATE: a setup step (CREATE TABLE IF NOT EXISTS and the like)
   that runs on first use and is skipped once it has succeeded.

   It keeps a flag, never a promise. Workers tie a promise to the request
   that made it: if that request ends first (the player closed the tab, a
   school network dropped it), the promise never settles, and any other
   request that awaits it fails with "This promise was created by a request
   that has since ended". A promise kept in module scope for every request to
   await turned one dropped request into an isolate whose quests, snow and
   the rest all failed until it was replaced (9 Dec 2026).

   So each request awaits only work it started itself. Until one has
   finished, two requests may both run the step; every step here is safe to
   run twice. A step that fails leaves the flag down, and the next request
   tries again.
   ========================================================================= */
export function once(step) {
  let done = false;
  return async (...args) => {
    if (done) return;
    await step(...args);
    done = true;
  };
}
