import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generalLessons, systems } from '../src/lessons/systems.ts';

test('four systems have distinct lessons and validated answers', () => {
  assert.deepEqual(generalLessons.map(lesson => lesson.id), ['asthma', 'ms', 'stone', 'reflux']);
  assert.equal(new Set(generalLessons.map(lesson => lesson.system)).size, 4);
  for (const lesson of generalLessons) {
    assert.ok(systems.some(system => system.id === lesson.system));
    assert.equal(lesson.choices.filter(choice => choice.id === lesson.correct).length, 1);
    assert.ok(lesson.objective && lesson.structure && lesson.question && lesson.normal && lesson.explanation);
    assert.match(lesson.source.url, /^https:\/\/www\.(nhlbi|ninds|niddk)\.nih\.gov\//);
  }
});

test('prompts do not disclose reflux direction or stone obstruction', () => {
  const stone = generalLessons.find(lesson => lesson.id === 'stone')!;
  const reflux = generalLessons.find(lesson => lesson.id === 'reflux')!;
  assert.doesNotMatch(`${stone.objective} ${stone.question}`, /tıkayan|engelle/i);
  assert.doesNotMatch(`${reflux.objective} ${reflux.question}`, /geri|yukarı/i);
});
