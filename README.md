# MakeCharacter

Two browser tools that share the same characters:

- **Character Studio** (`index.html`): design a 3D character.
- **Cutscene Editor** (`cutscene.html`): put your characters in a short movie and export it as a video.

Both are plain HTML files built with [three.js](https://threejs.org/), with no build step. Open `index.html`, or serve the folder (for example `python3 -m http.server`) so the community gallery can load.

## Putting the site online (one-time)

The site is meant to run on GitHub Pages:

1. In the repository on GitHub, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.

The **Deploy website** workflow then publishes the site on every push to `main`, at `https://tanishallam50-collab.github.io/makecharacter/`.

## Community gallery (no database)

Anyone can share a character they made, and it becomes part of the website itself:

1. In Character Studio, open the **Saved** tab and press **Share … on GitHub**. GitHub opens a new issue with the character already filled in. The person needs a free GitHub account.
2. The **Add shared character to gallery** workflow (`.github/workflows/gallery.yml`) checks the character with the same validator the website uses (`js/character.js`). It accepts only what Character Studio can produce: every field must be one the Studio makes, every number in range, every option a real option, every colour a hex colour, and names short plain text. Uploaded shirt pictures are never shared. Anything else is refused with a comment explaining why.
3. If the character passes, the workflow adds it to `characters/gallery.json`, commits it, closes the issue with a thank-you, and redeploys the site.

To remove a character from the gallery, delete its entry from `characters/gallery.json` and push.

Note: the check proves a character is something Studio could have made. It can't prove someone pressed the buttons themselves, but a hand-written file that passes is the same as one made in the Studio.

## Cutscene Editor

- **Cast:** up to 5 characters, from your own saved characters, the samples, the community gallery, or a character file.
- **Set:** Studio, Park, City night, Beach, Living room or Space.
- **Shots:** a storyboard of cards. For each shot, choose its length, camera (wide, medium, close-up, low angle, zoom in, orbit, pan), a caption, and a fade-in. For each character, choose where they stand, which way they face, their pose, their feeling, and what they say in a speech bubble.
- Characters walk to their new spot by themselves when you move them between shots, and walk in from the side when they join a scene.
- Play the whole movie or one shot, scrub through it, and undo changes.
- Record it as a video (WebM), and save or open movie files. Movies also save themselves in the browser.

## Character Studio

A 3D character creator that runs in the browser. It's one HTML file built with [three.js](https://threejs.org/), with no build step.

Open `index.html` in a browser, or serve the folder (for example `python3 -m http.server`) and visit it.

## What you can customise

- **Body:** height, build, chubbiness, muscle, shoulders, hips, leg length, arm length, head size, neck length, skin tone (any colour), freckles, blush, beauty mark, scar, face paint, arm tattoo
- **Face:** 11 expressions (neutral, smile, grin, laugh, surprised, sad, angry, wink, smirk, sleepy, silly), eye colour and size, eyelashes (none, short, long, dramatic), eyebrow thickness, nose size, ears (small, normal, big, elf), lip colour, and facial hair (stubble, moustache, goatee, full beard, wizard beard)
- **Hair:** 15 styles (short, side swoop, long, bob, ponytail, pigtails, braids, bun, space buns, curly, afro, mohawk, spiky, buzz, bald), a length and volume slider, any colour, and two-tone dye (dyed lengths or a single streak)
- **Clothes:** 8 tops (tee, long sleeve, tank, crop top, hoodie, jacket, sweater, dress), 9 shirt patterns plus **your own uploaded picture as the shirt texture**, custom chest print text, 4 bottoms with their own patterns (including denim), and 5 shoe styles
- **Extras:** 8 hats (cap, beanie, top hat, cowboy, wizard, crown, beret, party), 22 accessories you can combine (glasses, sunglasses, eye patch, face mask, earrings, nose ring, necklace, scarf, bow tie, tie, headphones, headband, flower, cat ears, horns, halo, backpack, cape, wings, watch, bracelets, belt), a metal colour, and a held item (sword, wand, coffee, balloon, shield, book, phone, ice cream)
- **Scene:** 9 poses (several animated), 7 backdrops and 4 lighting setups

You can download your character as a picture (PNG), a 3D model (GLB, in a .zip), a character file (JSON), or all three together. The 3D model opens in Blender, Windows 3D Viewer and game engines.

You can also randomise, undo, reset, take a snapshot, start from one of 4 sample characters, save characters in the browser, and copy, paste or open a character as JSON.
