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

## Prompt blocks (pasted into every sheet; real examples in art/lathinh/PROMPTS.md, art/typhu/PROMPTS.md)
- **STYLE** (VN version; for international swap "Vietnamese" for universal motifs, keep the rendering words): "the same chibi-painterly … game-art style as the earlier Bubble Arena game art in this chat: rich painterly storybook rendering with soft textured brushwork, cute rounded chibi proportions, bold clean shapes with confident warm dark-brown outlines, warm rich colours (lacquer red, saffron gold, jade green, indigo, warm cream) with small gold accents, soft top-left light. Every piece must read instantly at phone size: one bold simple silhouette, no clutter."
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
