import { test } from 'node:test';
import assert from 'node:assert/strict';
import names from '../data/surah-names.json' with {type:'json'};
import index from '../data/surahs.json' with {type:'json'};
import links from '../data/yaldosry_map.json' with {type:'json'};
import { findNumber, validPage, mediaUrl } from '../lib/recording.ts';

test('all 114 surahs have distinct recordings and valid first pages', () => {
  assert.equal(index.length,114);
  assert.equal(names.length,114);
  assert.equal(new Set(Object.values(links)).size,114);
  for (const {number,firstPage} of index) {
    assert.equal(findNumber(names, names[number-1]),number);
    assert.ok(firstPage >= 1 && firstPage <= 604);
    assert.ok(mediaUrl(links[number]));
  }
  assert.equal(index[1].firstPage,2);
  assert.equal(index[8].firstPage,187);
  assert.equal(index[113].firstPage,604);
});
test('matches full Arabic surah names only', () => {
  assert.equal(findNumber(names,'سُورَةُ ٱلنَّاسِ'),114);
  assert.equal(findNumber(names,'ق'),50);
  assert.equal(findNumber(names,'ص'),38);
  assert.equal(findNumber(names,'البق'),0);
  assert.equal(findNumber(names,''),0);
});
test('only the expected recording hosts and paths are accepted', () => {
  assert.equal(validPage('/quran/3103'),'https://yaldosry.com/quran/3103');
  assert.equal(validPage('https://example.org/quran/3103'),null);
  assert.equal(validPage('/about'),null);
  assert.equal(mediaUrl('https://media.altilawat.com/an-Naba&#039;%201.mp3'),links[78]);
  assert.equal(mediaUrl('https://example.org/sample.mp3'),null);
  assert.equal(mediaUrl('https://media.altilawat.com/sample.txt'),null);
});
