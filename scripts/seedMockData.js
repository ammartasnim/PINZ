// Seeds mock tags, packs, pins and generates placeholder SVG images.
//
// Usage:
//   node scripts/seedMockData.js            # insert mock data (idempotent)
//   node scripts/seedMockData.js --clean    # remove exactly the mock rows/images

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Pool } = require('pg');

const CLEAN = process.argv.includes('--clean');

const MOCK_TAGS = ['kawaii', 'pastel', 'food', 'hello kitty', 'pokemon', 'ghibli', 'holiday', 'dark'];

const MOCK_PACKS = [
  { name: 'Kawaii Snacks', emoji: '🍩', color: '#ffd9e8', description: 'Sweet little food pins with a kawaii twist.' },
  { name: 'Pastel Dream', emoji: '🎀', color: '#dbe7ff', description: 'Soft pastel shades for gentle everyday fits.' },
  { name: 'Anime Faves', emoji: '⭐', color: '#ffe4b3', description: 'Chibi and anime-inspired collectibles.' },
  { name: 'Kitty Collection', emoji: '🐱', color: '#ffe6f0', description: 'All the kitty energy, bow and whiskers included.' },
  { name: 'Chibi Adventure', emoji: '🎮', color: '#e6e6cc', description: 'Cute pixel, game and quest themed pins.' },
  { name: 'Night Owls', emoji: '🌙', color: '#ccccff', description: 'Dark, moody and moonlit favorites.' },
];

const MOCK_PINS = [
  { label: 'Strawberry Donut Pin', emoji: '🍩', color: '#ffd9e8', price: 4.5, pack: 'Kawaii Snacks', tags: ['food', 'kawaii'], description: 'A glazed donut with a strawberry drip. Sweet enough to snack on.' },
  { label: 'Melon Bread Charm', emoji: '🍞', color: '#d9f2d9', price: 4.0, pack: 'Kawaii Snacks', tags: ['food', 'kawaii'], description: 'Soft melon pan loaf pin for bakery lovers.' },
  { label: 'Cute Boba Cup', emoji: '🧋', color: '#ffe4c2', price: 4.5, pack: 'Kawaii Snacks', tags: ['food', 'kawaii', 'cute'], description: 'A bubble tea cup with extra pearls and a smile.' },
  { label: 'Cotton Candy Puff', emoji: '🍬', color: '#e0d0ff', price: 4.0, pack: 'Kawaii Snacks', tags: ['food', 'pastel'], description: 'Fluffy candy floss in a pastel swirl.' },
  { label: 'Cloudy Day Star', emoji: '⭐', color: '#dbe7ff', price: 5.0, pack: 'Pastel Dream', tags: ['pastel', 'kawaii'], description: 'A little star peeking from a raincloud.' },
  { label: 'Rainbow Bows', emoji: '🎀', color: '#ffe6e6', price: 5.5, pack: 'Pastel Dream', tags: ['pastel', 'kawaii'], description: 'Tiny pastel bows stacked in a row.' },
  { label: 'Sprinkle Heart', emoji: '💗', color: '#ffd9ec', price: 5.0, pack: 'Pastel Dream', tags: ['pastel', 'cute'], description: 'A candy heart dusted with sprinkles.' },
  { label: 'Moon Milk Charm', emoji: '🌙', color: '#e6e6fa', price: 6.0, pack: 'Pastel Dream', tags: ['pastel', 'dark'], description: 'A crescent moon floating in milky pastel.' },
  { label: 'Chibi Hero Mask', emoji: '🦸', color: '#ffe4b3', price: 6.5, pack: 'Anime Faves', tags: ['anime', 'cute'], description: 'Chibi hero mask for everyday sidekicks.' },
  { label: 'Sparkle Eyes', emoji: '✨', color: '#fff3cc', price: 5.5, pack: 'Anime Faves', tags: ['anime', 'kawaii'], description: 'All the sparkle, none of the glitter mess.' },
  { label: 'Studio Whimsy Cat', emoji: '🐈', color: '#d9ecff', price: 7.0, pack: 'Anime Faves', tags: ['anime', 'ghibli', 'cat'], description: 'A whimsical forest cat straight from a studio classic.' },
  { label: 'Mecha Robot Cutie', emoji: '🤖', color: '#d9d9d9', price: 6.5, pack: 'Anime Faves', tags: ['anime', 'dark'], description: 'A friendly little mecha with a soft spot.' },
  { label: 'Hello Cherry Kitty', emoji: '🍒', color: '#ffd9d9', price: 8.0, pack: 'Kitty Collection', tags: ['hello kitty', 'kawaii', 'food'], description: 'Cherry red bows and a sweet tooth.' },
  { label: 'Sleepy Kitten Paws', emoji: '🐾', color: '#e6d9ff', price: 7.0, pack: 'Kitty Collection', tags: ['cat', 'cute', 'kawaii'], description: 'Naptime kitty paws for calm days.' },
  { label: 'Kitty Space Ride', emoji: '🚀', color: '#d9e6ff', price: 7.5, pack: 'Kitty Collection', tags: ['hello kitty', 'cat', 'pastel'], description: 'A kitty blasting off in a tiny rocket.' },
  { label: 'Bow-Collar Kitten', emoji: '🎀', color: '#ffe6f0', price: 8.0, pack: 'Kitty Collection', tags: ['hello kitty', 'cute'], description: 'A kitten with its best bow on.' },
  { label: 'Poke Ball Chibi Charm', emoji: '🔴', color: '#ffcccc', price: 5.5, pack: 'Chibi Adventure', tags: ['pokemon', 'cute', 'red'], description: 'Gotta catch this chibi red-and-white cutie.' },
  { label: 'Retro Game Heart', emoji: '❤️', color: '#ffe0e0', price: 6.0, pack: 'Chibi Adventure', tags: ['anime', 'cute', 'music'], description: 'One-up your fit with this pixel heart.' },
  { label: 'Adventurer Chibi Fox', emoji: '🦊', color: '#ffecd9', price: 6.5, pack: 'Chibi Adventure', tags: ['kawaii', 'cute'], description: 'A brave little fox ready for quests.' },
  { label: 'Mystery Dungeon Key', emoji: '🔑', color: '#e6e6cc', price: 5.5, pack: 'Chibi Adventure', tags: ['anime', 'dark'], description: 'A dungeon key with a mysterious shine.' },
  { label: 'Nocturnal Cat Soul', emoji: '🌙', color: '#ccccff', price: 6.0, pack: 'Night Owls', tags: ['dark', 'emo', 'cat'], description: 'For cats who only come alive at night.' },
  { label: 'Goth Ribbon Locks', emoji: '🖤', color: '#d9cce6', price: 6.5, pack: 'Night Owls', tags: ['dark', 'emo'], description: 'Black ribbons and soft locks, daydream mood.' },
  { label: 'Midnight Star Gaze', emoji: '🌌', color: '#c9d6f2', price: 7.0, pack: 'Night Owls', tags: ['dark', 'pastel'], description: 'A deep night sky dotted with stars.' },
  { label: 'Frosty Holiday Bear', emoji: '🎄', color: '#d6ecd9', price: 6.5, pack: 'Night Owls', tags: ['holiday', 'cute', 'kawaii'], description: 'A cozy bear ready for the holidays.' },
];

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');

function makeSvg(color, emoji, label) {
  const escaped = String(label).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect width="200" height="200" fill="${color}"/>
  <rect x="6" y="6" width="188" height="188" rx="12" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="3"/>
  <text x="100" y="118" font-size="92" text-anchor="middle">${emoji}</text>
  <text x="100" y="176" font-size="15" font-family="Tahoma, sans-serif" font-weight="bold" text-anchor="middle" fill="#333">${escaped}</text>
</svg>
`;
}

function writeSvgIfMissing(relPath, content) {
  const abs = path.join(UPLOADS_ROOT, relPath);
  if (fs.existsSync(abs)) return;
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function cleanUploadedFile(relPath) {
  const abs = path.join(UPLOADS_ROOT, relPath);
  if (fs.existsSync(abs)) fs.unlinkSync(abs);
}

async function main() {
  const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  try {
    if (CLEAN) {
      const labels = MOCK_PINS.map((p) => p.label);
      const packNames = MOCK_PACKS.map((p) => p.name);

      const pinsRes = await pool.query('SELECT id FROM pins WHERE label = ANY($1::text[])', [labels]);
      const pinIds = pinsRes.rows.map((r) => r.id);
      if (pinIds.length > 0) {
        await pool.query('DELETE FROM pin_tags_join WHERE pin_id = ANY($1::int[])', [pinIds]);
      }
      await pool.query('DELETE FROM pins WHERE label = ANY($1::text[])', [labels]);
      await pool.query('DELETE FROM pin_packs WHERE name = ANY($1::text[])', [packNames]);
      await pool.query('DELETE FROM pin_tags WHERE name = ANY($1::text[])', [MOCK_TAGS]);

      for (let i = 0; i < MOCK_PINS.length; i++) {
        const n = String(i + 1).padStart(2, '0');
        cleanUploadedFile(`thumbnails/mock-pin-${n}.svg`);
        cleanUploadedFile(`imgs/mock-pin-${n}.svg`);
      }
      for (let i = 0; i < MOCK_PACKS.length; i++) {
        const n = String(i + 1).padStart(2, '0');
        cleanUploadedFile(`covers/mock-pack-${n}.svg`);
      }

      console.log(`Cleaned ${pinIds.length} mock pins, ${MOCK_PACKS.length} mock packs, ${MOCK_TAGS.length} mock tags.`);
      return;
    }

    // 1) Tags
    const tagIdByName = {};
    for (const name of MOCK_TAGS) {
      await pool.query('INSERT INTO pin_tags (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);
    }
    const tagsRes = await pool.query('SELECT id, name FROM pin_tags WHERE name = ANY($1::text[])', [MOCK_TAGS]);
    for (const t of tagsRes.rows) tagIdByName[t.name] = t.id;

    // 2) Packs + cover images
    const packIdByName = {};
    for (let i = 0; i < MOCK_PACKS.length; i++) {
      const p = MOCK_PACKS[i];
      const n = String(i + 1).padStart(2, '0');
      const coverRel = `covers/mock-pack-${n}.svg`;
      writeSvgIfMissing(coverRel, makeSvg(p.color, p.emoji, p.name));
      const cover = `/uploads/${coverRel}`;

      let res = await pool.query('SELECT id FROM pin_packs WHERE name = $1', [p.name]);
      if (res.rows.length === 0) {
        res = await pool.query(
          'INSERT INTO pin_packs (name, description, cover_img) VALUES ($1, $2, $3) RETURNING id',
          [p.name, p.description, cover]
        );
      } else {
        await pool.query('UPDATE pin_packs SET cover_img = $1, description = $2 WHERE id = $3', [cover, p.description, res.rows[0].id]);
      }
      packIdByName[p.name] = res.rows[0].id;
    }

    // 3) Pins + thumbnail images + tag links
    let inserted = 0;
    let skipped = 0;
    for (let i = 0; i < MOCK_PINS.length; i++) {
      const pin = MOCK_PINS[i];
      const n = String(i + 1).padStart(2, '0');
      const thumbRel = `thumbnails/mock-pin-${n}.svg`;
      writeSvgIfMissing(thumbRel, makeSvg(pin.color, pin.emoji, pin.label));
      const url = `/uploads/${thumbRel}`;

      const existing = await pool.query('SELECT id FROM pins WHERE label = $1', [pin.label]);
      if (existing.rows.length > 0) {
        skipped++;
        continue;
      }

      const insertRes = await pool.query(
        `INSERT INTO pins (label, price, thumbnail, img, description, is_public, pack_id)
         VALUES ($1, $2, $3, $3, $4, TRUE, $5)
         RETURNING id`,
        [pin.label, pin.price, url, pin.description, packIdByName[pin.pack] || null]
      );
      const pinId = insertRes.rows[0].id;

      for (const tagName of pin.tags) {
        const tagId = tagIdByName[tagName];
        if (!tagId) continue;
        await pool.query(
          'INSERT INTO pin_tags_join (pin_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [pinId, tagId]
        );
      }
      inserted++;
    }

    console.log(`Tags: ${MOCK_TAGS.length} ensured.`);
    console.log(`Packs: ${MOCK_PACKS.length} ensured (${Object.keys(packIdByName).length}).`);
    console.log(`Pins: inserted ${inserted}, skipped ${skipped} (already present).`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
