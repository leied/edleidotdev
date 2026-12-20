# Tower rewrite

Resume on `agent/tower-portfolio`. Read this file, then check the current diff and run `pnpm build`. The original site is preserved at commit `370b79d` and in a verified, external ZIP. Keep the archived design folder untouched. The owner's local design folder is in Projects/dropbox/20261219/tower-concept. PLAN.md has the storyboard, PROJECTS.md has local evidence, and daily-demo.html has real formatter output for sample events.

## Checkpoint for the next session

Edward explicitly rejected the previous design. Reuse only verified facts and links. Take visual direction exclusively from the approved tower artwork, the two film references and the new brief. Do not import prior layouts, motifs, typography or interactions.

The nine stops share a reversible camera path. `src/architecture.ts` projects the room artwork onto shallow depth meshes and builds the exterior portal. `src/stairwell.ts` builds the stairs, landings, handrails, window frames and illuminated signs. `src/tower.ts` moves the camera through the shared interior and keeps only adjacent room models in the GPU cache. The rooms are designed for viewing along this path.

The first response includes small previews of all floors. Motion starts with CSS and upgrades to WebGL. Data Saver and browsers without WebGL use the animated cutaway lift. A slow download alone should never pause the journey. Check the built site with `pnpm build && node --test` and `pnpm preview` when evaluating transfer size.

The HTML path works independently. Motion is optional and the floor index has a miniature cutaway on larger screens. Keep the copy, links, anchors and keyboard navigation usable if the canvas fails. Each featured floor has a short summary and an interactive sample. The Demos menu cycles through all five projects. Keep product links separate from these local simulations.

Desktop and mobile Chromium emulation covered entry, slow scrolling, a rapid reversal, stopping midway, keyboard selection, direct links, pause and resume, reduced motion, WebGL failure, disabled JavaScript, nested paths and résumé printing. Review frame rate and touch interaction on physical devices before release.

## Camera checks

1. Enter the lit exterior window, then tap **Next floor** in the drawing studio. The camera should turn toward the stairs, climb alongside the glass and turn into the library. The height scale follows the modeled four metres per storey.
2. Interrupt a flight with a wheel or swipe. Stop halfway and scroll backward. Check the new room label clears before the project copy appears.
3. Block the library image and check that the doorway still has a preview. Disable WebGL to check the cutaway lift. Test reduced motion, direct links and the floor index.
4. Check the last flight ends on the rooftop and verify that the About text remains dark against the sky.

## Milestones

- [x] Back up the old site, study both reference clips and verify the public project descriptions against available local checkouts.
- [x] Prepare optimized artwork and locally served Manrope with system monospace. Use the Commons image for qgen.
- [x] Deliver the complete reading path as static HTML with direct links. Include a printable résumé, llms.txt, structured data, robots and a sitemap. Keep the mission statement unpublished until Edward supplies it. Only list research interests until there is public work to cite.
- [x] Build the native scroll journey. Start wide, approach a window and climb from studio to library. Use real perspective geometry, moving mist, gentle idle motion, and a fully usable still mode. Validate the first flight before adjusting later floors.
- [x] Finish the Commons, study, observatory, Everything Else, research and rooftop. Give every stop a keyboard-accessible shortcut. Keep the pause control accessible.
- [x] Add short local demonstrations for all five featured projects. DailyCalSync fills the calendar section of an Obsidian note in the background.
- [ ] Test desktop and phone framing, contrast, keyboard navigation, reduced motion, WebGL failure, JavaScript off, direct hashes, print and nested paths. Validate Cloudflare without publishing and open a feature PR.

## Review before release

Use the static reading path as the baseline. Load 3D progressively and keep content out of the canvas. Review the camera on real devices, especially vertical screens. Never publish private source paths or personal data in the build. Keep the existing Cloudflare target and allow GitHub Pages subpaths. Deployment remains manual.
