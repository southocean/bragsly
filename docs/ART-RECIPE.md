# Art recipe (from the game-build session, 5 Dec 2026)

How the house art is made, for the international edition. Claude does all of it; never hand Nam prompts to paste.

## Driving ChatGPT
- Nam's real Chrome via Claude in Chrome. Only the existing chat "Art prompts" (https://chatgpt.com/c/6b0f6d5d-41c4-83ed-80f5-a64eaf512968): never a new chat per image; its history keeps the style consistent.
- One prompt = one sheet. Click the composer, type the full prompt, Enter, wait 40–90 s (look for a new img with naturalWidth >= 1000), then download with the helper. Keep each javascript call under ~40 s (CDP times out at 45 s).
- Download helper (inject, then call):
  `window.__grab = async (name) => { const imgs=[...document.querySelectorAll('img')].filter(i=>i.naturalWidth>=1000); const im=imgs[imgs.length-1]; const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0); const b=await new Promise(r=>c.toBlob(r,'image/png')); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); a.remove(); return [im.naturalWidth, im.naturalHeight, b.size]; }`
  The file lands in C:/Users/Nam/Downloads; move it to art/<id>/src/.
- Free plan: few generations a day. Pack 6–12 pieces a sheet; every prompt starts "Generate the image now, no questions." and carries the full style; never a style-only message. If ChatGPT says the limit is reached, stop and resume later.
- Sizes: 1536×1024 landscape sheets; covers 16:9 (1536×864); backgrounds 1920×1080 + portrait 1080×1920 (no magenta).

## The workflow: decide the style first, check for AI tells last
1. **Read this file and `docs/NAM-NGU.md` D10 before any prompt.**
2. **Write the game's art direction** into `docs/games/<id>.md` under "## Art direction" before generating anything:
   - the mood in three words;
   - one named style reference (a movement, technique or era);
   - the palette (3–5 named colours);
   - the light;
   - how much empty space;
   - what the cover's single subject is.
3. **Generate**, using the STYLE block written for that game, plus the RESTRAINT block below.
4. **Before wiring anything in,** run the AI-tells check below on every piece, at full size and at phone size, and reject or edit what fails.
5. **Judge the covers as a set** on the front page (see `.claude/agents/nam-int.md`).

## Style follows the game (Nam, 6 Dec 2026)
There is **no house style**. Chibi is one option, not the brand. Each game's art comes from its own gameplay, vibe and mood:
- A silly, chaotic game can be loud and cartoony.
- A tense bluffing game can be dark and elegant.
- A calm or clever game can be minimal: paper, ink and a lot of white, like the Mộng Nam writing studio (made under Scrivener's influence).

What holds the site together is the shell (logo, type, buttons, spacing), not one illustration style.

Starting points for the opening four (decide properly in each game's doc before the next art pass):

| Game | Mood | A style that would fit |
|---|---|---|
| Boom Brew | silly, risky, bubbling | Cartoony storybook (the current art fits) |
| Zingers | cheeky, showy, a night out | Belle Époque cabaret posters: flat colour, bold shapes, a few inks |
| Odd One Out | sneaky, elegant, suspicious | Venetian masquerade: black, deep teal and gold leaf, dramatic but sparse |
| Palette | calm, clever, artistic | Minimal studio: off-white paper, the colours themselves are the art, lots of space |

## Keep the AI look down (Nam, 6 Dec 2026)
Nam can feel "AI art" without naming it. These are its tells, from research (designers, Berkeley's Hany Farid, an aesthetics paper) plus our own rejections, with what to do instead.

| The tell | What it looks like | Do instead |
|---|---|---|
| **Horror vacui** (fear of empty space) | Every corner filled with props, sparkles, swirls and background detail; no place for the eye to rest | Ask for a lot of negative space ("at least half the frame empty, plain background"). One subject. Then crop and cut. |
| **Even detail everywhere** | The same high detail and finish on the subject, the edges and the background, so nothing leads the eye | One focal point in full detail; let edges and background go simple, loose or flat |
| **Plastic polish** | Glossy, airbrushed skin and surfaces; a specular shine on everything; looks 3D-rendered even when "painted" | Ask for matte, flat colour, and a real technique: gouache, linocut, screen print, ink and wash, risograph. Allow grain and uneven edges. |
| **Glow and haze** | Rim light on every edge, god rays, bloom, bokeh, floating particles, magic dust | Ban them by name: "no glow, no haze, no particles, no sparkles, no lens effects". Ask for one plain light, or flat light. |
| **Over-saturated colour** | Everything vivid and high-contrast; teal-and-orange or purple-and-gold grading | Name a limited palette of 3–5 colours. Lower the saturation in editing. |
| **Dead-centre and symmetric** | Subject in the exact middle, posed head-on like a hero shot; faces perfectly symmetric | Ask for an off-centre, cropped or unexpected angle. Real faces are a little uneven. |
| **The generic house look** | A blend of every artist at once with no point of view: big glossy eyes, the same smile, the same "epic" mood | Give a specific style reference and mood in words. Different games get different references. |
| **Mush on close inspection** | Objects melting into each other, ornaments that mean nothing, garbled letters, wrong hands and counts (dice pips, fingers) | Zoom in on every piece. No text in images. Redraw or reject anything that doesn't hold up. |
| **Everything is epic** | Dramatic stakes and a cinematic mood for a simple thing | Match the energy to the game: a calm game gets calm art |

What to ask for:
- **The RESTRAINT block** (paste into every prompt): "Restrained and deliberate, like a human illustrator with a clear point of view. Generous empty space. One focal subject. Matte, flat colour, visible technique. No glow, haze, rim light, sparkles, particles, lens effects or glossy shine. Limited palette."
- **After generation, edit like a designer:** crop, remove elements, mute colour. Doing less is the fix more often than regenerating.

## Wacky but professional (Nam, 6 Dec 2026)
- **Where the fun comes from:** exaggeration (big heads, stretched poses, extreme expressions), never from the number of things in the picture.
- **Where the polish comes from:** strict, repeated rules: one palette, one line weight, one shape language, flat colour.
- **Bright colour is fine** when it's 3–4 flat colours plus black. The limited-palette rule is about *how many* colours, not how loud they are.
- **Name a real tradition, never another game's look:**
  - 1950s–60s limited-animation cartoons (UPA, Hanna-Barbera backgrounds);
  - rubber-hose cartoons;
  - Memphis design;
  - mid-century poster art;
  - sticker art;
  - risograph zines.
- **Make a one-page style sheet per game before the real sheets.** One character in 3 expressions plus the palette swatches. Then start every later prompt from it ("same style as the style sheet above").
- **WACKY block** (on top of RESTRAINT): "Flat 2D vector cartoon, thick even black outlines, no gradients, no 3D shading (at most one flat hard-edged shadow), bold flat colours from this palette only: …. Exaggerated proportions and a big, clear facial expression. Simple geometric shapes. One character, plain solid background."

## Prompt blocks (pasted into every sheet; real examples in art/lathinh/PROMPTS.md, art/typhu/PROMPTS.md)
- **STYLE:** written per game from its art direction (above). The old Bubble Arena block is one example, not the default: "chibi-painterly storybook rendering with soft textured brushwork, cute rounded chibi proportions, bold clean shapes with warm dark-brown outlines, warm rich colours, soft top-left light. Every piece must read instantly at phone size: one bold simple silhouette, no clutter."
- **MAGENTA**: "Background: a perfectly flat, plain solid magenta #FF00FF everywhere around the pieces, no shadows, gradients, glow, texture or vignette. WIDE magenta gutters between pieces (at least 10% of the image width), every piece centred in its own invisible cell, nothing touching the cell edges or another piece, no magenta inside the pieces. Absolutely no text, letters, numbers, labels, borders, frames or grid lines."
- Card faces add: "a bold sticker-like illustration with a thin warm cream outline around the whole object; each object a clearly different main colour and silhouette". Characters add "natural hands with five fingers" and describe each person per cell (age, hair, outfit, colour).
- Grids: 3×2 (cards, characters), 4×2, 4×3 (icons/props), 6×4 (small icons). Name every cell "Top row, left to right: 1) … Bottom row: …".

## Cutting
- Template: art/typhu/cut_typhu.py (per-game cutters art/<id>/cut_<id>.py): magenta mask r>170 & b>170 & g<110 & |r−b|<90; split_sheet by row/column bands; key_alpha flood-fills magenta from the border; unpink defringes; on_square / card(cell, 360, 504) / cover_fit; WEBP quality 82–85, method 6. Outputs art/<id>/*.webp, sources art/<id>/src/.
- `python art/<id>/cut_<id>.py preview` writes src/_preview.png (pieces on green): eyeball before wiring in.
- Old Pháo Nổ cutter art/cut.py: 3×2 sheets, longest side 440, webp 82 → art/cards/<name>.webp.
- Record exact prompts in art/<id>/PROMPTS.md.

## Lessons (Nam's rejections)
- Eyeball every image: hands, hair under hats, dice faces, anatomy (Khẩn Hoang cover was rejected for exactly these).
- Gutters ≥10% or neighbours bleed into cells.
- Colours near magenta (violet, hot pink, purple) get keyed out: avoid, or key them separately (Tỷ Phú key_tight()).
- No soft glows or haze: ask for "crisp hard-edged shapes".
- No text in images; names and numbers are drawn in code. Original art only, never a famous game's look. Art stays transparent; card frames are CSS.
