import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_APP_STATE } from '../data/seedData';
import {
  TAG_COLOR_PALETTE,
  buildAttachmentAdditionPatch,
  buildNoteAdditionPatch,
  buildStageTransitionPatch,
  buildTagAdditionPatch,
  filterTimelineEvents,
  getStageStepIndex,
  groupTimelineByDay,
  hydrateProjectWithDefaults,
} from './projectDetail';

test('TAG_COLOR_PALETTE exposes 12 distinct color swatches for custom tag creation', () => {
  assert.equal(TAG_COLOR_PALETTE.length, 12);
  const uniqueIds = new Set(TAG_COLOR_PALETTE.map((c) => c.id));
  assert.equal(uniqueIds.size, 12);
});

test('buildTagAdditionPatch validates duplicates/empty names and appends timeline event', () => {
  const project = hydrateProjectWithDefaults(INITIAL_APP_STATE.projects[0]);
  const emptyRes = buildTagAdditionPatch(project, '   ', 'blue', '陈默');
  assert.equal(emptyRes.tag, null);
  assert.ok(emptyRes.error);

  const added = buildTagAdditionPatch(project, '核心大促', 'emerald', '陈默');
  assert.ok(added.tag);
  assert.equal(added.tag?.color, 'emerald');
  assert.equal(added.tags.length, (project.tags?.length ?? 0) + 1);
  assert.equal(added.timeline[0].type, 'tag_update');
  assert.equal(added.timeline[0].detail, '核心大促');

  const duplicate = buildTagAdditionPatch(
    { ...project, tags: added.tags },
    '核心大促',
    'amber',
    '陈默',
  );
  assert.equal(duplicate.tag, null);
  assert.ok(duplicate.error?.includes('已存在'));
});

test('buildStageTransitionPatch updates stage, progress, history, and timeline together', () => {
  const project = hydrateProjectWithDefaults(INITIAL_APP_STATE.projects[0]);
  const patch = buildStageTransitionPatch(project, 'review', '陈默');

  assert.equal(patch.stage, 'review');
  assert.ok(patch.progress >= 85);
  assert.equal(patch.stageHistory?.[0].stage, 'review');
  assert.equal(patch.stageHistory?.[0].fromStage, 'active');
  assert.equal(patch.timeline?.[0].type, 'stage_change');
  assert.equal(getStageStepIndex(patch.stage), 2);
});

test('buildNoteAdditionPatch and buildAttachmentAdditionPatch create synced timeline entries', () => {
  const project = hydrateProjectWithDefaults(INITIAL_APP_STATE.projects[0]);

  const notePatch = buildNoteAdditionPatch(
    project,
    '商家确认增加 15% 华东仓安全库存',
    '客户沟通',
    '陈默',
    true,
  );
  assert.ok(notePatch.note);
  assert.equal(notePatch.note?.pinned, true);
  assert.equal(notePatch.timeline[0].type, 'note_added');

  const filePatch = buildAttachmentAdditionPatch(
    project,
    '华东仓补充协议',
    '合同协议',
    'PDF',
    '陈默',
  );
  assert.equal(filePatch.file?.name, '华东仓补充协议.pdf');
  assert.equal(filePatch.timeline[0].type, 'file_uploaded');
});

test('filterTimelineEvents and groupTimelineByDay organize chronological events cleanly', () => {
  const project = hydrateProjectWithDefaults(INITIAL_APP_STATE.projects[0]);
  const notePatch = buildNoteAdditionPatch(project, '测试备注', '内部协同', '陈默');
  const stagePatch = buildStageTransitionPatch(
    { ...project, timeline: notePatch.timeline },
    'review',
    '陈默',
  );
  const events = stagePatch.timeline ?? [];

  const stageOnly = filterTimelineEvents(events, 'stage');
  assert.ok(stageOnly.every((e) => e.type === 'stage_change' || e.type === 'field_update'));

  const notesTagsOnly = filterTimelineEvents(events, 'notes_tags');
  assert.ok(notesTagsOnly.some((e) => e.type === 'note_added'));

  const grouped = groupTimelineByDay(events);
  assert.ok(grouped.length >= 1);
  assert.equal(grouped[0].dayGroup, '今天');
});
