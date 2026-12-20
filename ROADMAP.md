# Tower rewrite

Resume on `agent/tower-portfolio`. Read this file, then check the current diff and run `pnpm build`. The original site is preserved at commit `370b79d` and in a verified, external ZIP. Keep the archived design folder untouched. The owner's local design folder is in Projects/dropbox/20261219/tower-concept. PLAN.md has the storyboard, PROJECTS.md has local evidence, and daily-demo.html has real formatter output for sample events.

## Checkpoint for the next session

Edward explicitly rejected the previous design. Reuse only verified facts and links. Take visual direction exclusively from the approved tower artwork, the two film references and the new brief. Do not import prior layouts, motifs, typography or interactions.

The current branch is a working static first pass with all nine stops, native scrolling, subtle idle drift, motion controls, direct navigation, a sample DailyCalSync note and résumé. It is not yet the 3D experience. Three.js is installed. Next implement the perspective flight in src/tower.ts, progressively mounted in #stage from src/main.ts. The lit window on the right facade near (1346, 614) of the 1672 × 940 exterior is a candidate entry point. Keep the existing HTML reading path for reduced motion and failed graphics initialization. Replace the temporary idle drift on enhanced devices. Test the exterior, studio and library before investing in more rooms. The remaining demos and release checks below are pending.

## Approved camera sequence for the next prototype

Build the studio-to-library ascent first, following the wide exterior approach and window entry. The visitor should feel like they are moving through one building.

1. **Depart.** Fade the studio copy and pull back to reveal the room.
2. **Rise.** Tilt the camera slightly upward as it climbs. Model the walls, window frames, ceiling beams and foreground furniture in 3D so nearby objects move faster than the distant mountains.
3. **Cross the slab.** Let a concrete floor slab briefly fill the frame. Use that moment of natural occlusion to switch the room behind it.
4. **Arrive.** Reveal the library from above the slab, glide toward the reading desk, then bring in the next project title and copy.

Tie camera position, tilt and text visibility to native scroll progress. A visitor can stop halfway, reverse along the same path or jump directly to a floor. Keep inertia subtle and let it settle quickly. Idle drift must never advance the journey. Preserve the mountain horizon across windows while changing elevation and gradually shift the lighting from morning through sunset to midnight.

Before extending the sequence, test slow scrolling, a rapid reversal at the slab, a pause halfway through, and a direct jump to the library on desktop and phone. Keep the still reading path available throughout.

## Milestones

- [x] Back up the old site, study both reference clips and verify the public project descriptions against available local checkouts.
- [x] Prepare optimized artwork and locally served Manrope and IBM Plex Mono. Use the Commons image for qgen.
- [x] Deliver the complete reading path as static HTML with direct links. Include a printable résumé, llms.txt, structured data, robots and a sitemap. Keep the mission statement unpublished until Edward supplies it. Only list research interests until there is public work to cite.
- [ ] Build the native scroll journey. Start wide, approach a window and climb from studio to library. Use real perspective geometry, moving mist, gentle idle motion, and a fully usable still mode. Validate the first flight before adjusting later floors.
- [ ] Finish the Commons, study, observatory, Everything Else, research and rooftop. Give every stop a keyboard-accessible shortcut. Keep the camera optional.
- [ ] Add short product demonstrations with sample data. DailyCalSync simply fills the calendar section of an Obsidian note in the background. Do not simulate a calendar editor. Verify Embedidraw and TransitCast before making claims beyond the public site.
- [ ] Test desktop and phone framing, contrast, keyboard navigation, reduced motion, WebGL failure, JavaScript off, direct hashes, print and nested paths. Validate Cloudflare without publishing and open a feature PR.

## Review before release

Use the static reading path as the baseline. Load 3D progressively and keep content out of the canvas. Review the camera on real devices, especially vertical screens. Never publish private source paths or personal data in the build. Keep the existing Cloudflare target and allow GitHub Pages subpaths. Deployment remains manual.
