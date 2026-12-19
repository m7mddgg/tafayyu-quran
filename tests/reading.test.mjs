import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duePrayer, readPagesFrom, verseText } from '../lib/reading.ts';
import { authorized } from '../lib/authorization.ts';

const opening = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const verse = (number,numberInSurah,text) => verseText({surah:{number},numberInSurah,text});
test('Fatiha 1 retains the whole verse', () => {
  assert.equal(verse(1,1,'\ufeff'+opening),opening);
});
test('Naml 30 retains the embedded basmala', () => {
  const text = 'إِنَّهُۥ مِن سُلَيْمَٰنَ وَإِنَّهُۥ ' + opening;
  assert.equal(verse(27,30,text),text);
});
test('only a separate opening prefix is removed', () => {
  assert.equal(verse(2,1,opening+' الم'),'الم');
  assert.equal(verse(2,1,'بسم الله الرحمن الرحيم الم'),'الم');
  assert.equal(verse(9,1,'براءة من الله ورسوله'),'براءة من الله ورسوله');
  assert.equal(verse(2,1,'الم'),'الم');
});
test('migration saves a backup and does not undo later removals', () => {
  const values = new Map([['readPages','[2]'],['khatmah_pages','[2,4,4,605]']]);
  const store = {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  assert.deepEqual(readPagesFrom(store),[2,4]);
  assert.ok(values.has('khatmah_backup'));
  store.setItem('readPages','[2]');
  assert.deepEqual(readPagesFrom(store),[2]);
});
test('delayed tick fires once and sunrise never triggers adhan', () => {
  const times = [{name:'الفجر',time:'05:00'}, {name:'الشروق',time:'06:00'}];
  const at = new Date(2026,1,1,5).getTime();
  assert.equal(duePrayer(times,at-1000,at+2000)?.name,'الفجر');
  assert.equal(duePrayer(times,at+2000,at+3000),undefined);
  assert.equal(duePrayer(times,at+3599000,at+3601000),undefined);
});
test('cron requires a configured secret and matching bearer header', () => {
  const request = token => new Request('https://example.org',{headers:{authorization:'Bearer '+token}});
  delete process.env.CRON_SECRET;
  assert.equal(authorized(request('undefined')),false);
  process.env.CRON_SECRET='test';
  assert.equal(authorized(request('wrong')),false);
  assert.equal(authorized(request('test')),true);
});

import { snapshot, restore } from '../lib/progress.ts';

function memory() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key,value) => values.set(key,value),
    removeItem: key => values.delete(key)
  };
}
test('a portable backup restores goals, progress, history and the saved page', () => {
  const from = memory();
  from.setItem('readPages','[1,2,5]');
  from.setItem('hifzPages','[604]');
  from.setItem('hifzGoal','365');
  from.setItem('quran_saved_page','379');
  from.setItem('reading_history','{"2026-12-12":3}');
  from.setItem('adhan_enabled','1');
  const to = memory();
  to.setItem('readPages','[3]');
  restore(to,JSON.parse(JSON.stringify(snapshot(from))));
  assert.deepEqual(snapshot(to).progress, snapshot(from).progress);
  assert.equal(to.getItem('adhan_enabled'),null);
  restore(to,JSON.parse(to.getItem('tafayyu_before_restore')));
  assert.deepEqual(snapshot(to).progress,{readPages:'[3]'});
});
test('invalid backups cannot overwrite device settings or existing progress', () => {
  const target = memory();
  target.setItem('readPages','[2]');
  for (const progress of [{readPages:'[605]'},{readPages:'[1,1]'},{quran_saved_page:'0'},{adhan_enabled:'1'}]) {
    assert.throws(()=>restore(target,{...snapshot(target),progress}));
    assert.equal(target.getItem('readPages'),'[2]');
    assert.equal(target.getItem('tafayyu_before_restore'),null);
  }
});

test('missing and damaged storage can still recover valid legacy pages', () => {
  const store = memory();
  store.setItem('readPages','not json');
  store.setItem('khatmah_pages','[1,2,2,604,605,-1]');
  assert.deepEqual(readPagesFrom(store),[1,2,604]);
  assert.deepEqual(readPagesFrom(store),[1,2,604]);
});
