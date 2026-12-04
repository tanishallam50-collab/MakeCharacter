// Adds a character shared from Character Studio to characters/gallery.json.
// Runs from .github/workflows/gallery.yml when an issue titled "Character: ..." is opened.
// The issue text is untrusted: it is only parsed as JSON and checked with the same
// validator the website uses, so only characters Character Studio can produce get in.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const Kit = require('../../js/character.js');

const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const issue = event.issue;
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const galleryFile = path.join(__dirname, '..', '..', 'characters', 'gallery.json');

async function api(p, method = 'GET', body) {
  const r = await fetch(`https://api.github.com/repos/${repo}${p}`, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${method} ${p}: ${r.status} ${await r.text()}`);
  return r.json();
}
async function reply(message, accepted) {
  await api(`/issues/${issue.number}/comments`, 'POST', { body: message });
  await api(`/issues/${issue.number}`, 'PATCH', { state: 'closed', state_reason: accepted ? 'completed' : 'not_planned' });
}
// Show a name inside a code span so it can't mention people or add formatting.
const code = (s) => '`' + String(s).replace(/`/g, "'") + '`';
const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });

async function main() {
  const body = String(issue.body || '');
  if (body.length > 20000) return reply('This submission is too long to be a Character Studio character.', false);
  const m = body.match(/```json\s*\n([\s\S]*?)\n```/);
  if (!m) return reply("I couldn't find a character in this issue. Use the **Share** button on the Saved tab of Character Studio; it fills this in for you.", false);
  let data;
  try { data = JSON.parse(m[1]); } catch { return reply('The character data is damaged. Please use the Share button again without editing the text.', false); }

  const check = Kit.validate(data, { share: true });
  if (!check.ok) {
    return reply(`This character can't be added:\n\n${check.errors.map((e) => '- ' + e).join('\n')}\n\nOnly characters made in Character Studio can be shared.`, false);
  }
  const character = check.character;
  const same = JSON.stringify(character);

  git('config', 'user.name', 'github-actions[bot]');
  git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
  for (let attempt = 0; ; attempt++) {
    git('fetch', 'origin', 'main');
    git('reset', '--hard', 'origin/main');
    const gallery = JSON.parse(fs.readFileSync(galleryFile, 'utf8'));
    gallery.characters = Array.isArray(gallery.characters) ? gallery.characters : [];
    if (gallery.characters.some((c) => JSON.stringify(c.character) === same)) {
      return reply('This exact character is already in the gallery.', false);
    }
    const slug = character.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character';
    gallery.characters.push({
      id: `${slug}-${issue.number}`,
      by: issue.user.login,
      added: new Date().toISOString().slice(0, 10),
      issue: issue.number,
      character,
    });
    fs.writeFileSync(galleryFile, JSON.stringify(gallery, null, 1) + '\n');
    git('add', 'characters/gallery.json');
    git('commit', '-m', `Add ${character.name} to the gallery (#${issue.number})`);
    try { git('push', 'origin', 'HEAD:main'); break; }
    catch (e) { if (attempt >= 3) throw e; }
  }
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'added=true\n');
  await reply(`Thanks! ${code(character.name)} is now in the community gallery. It shows up on the website in a few minutes, once the site redeploys.`, true);
}

main().catch((e) => { console.error(e); process.exit(1); });
