// Shared visit summaries and drawing reuse. Originals stay immutable and markups stay per visit.
export function walkSummary(walk) {
  const count = key => (walk[key] || []).filter(item => !item.archived).length;
  return {
    drawings: count('drawings'), notes: count('notes'), media: count('media'),
    open: (walk.issues || []).filter(item => !item.archived && item.status !== 'resolved').length,
    pending: (walk.checklists || []).flatMap(list => list.items).filter(item => item.status === 'pending').length,
    failed: (walk.checklists || []).flatMap(list => list.items).filter(item => item.status === 'fail').length,
  };
}

export function reuseDrawings(source, visit, id) {
  return source.drawings.filter(drawing => !drawing.archived).map(drawing => ({
    id: id(), name: drawing.name, mime: drawing.mime, date: visit.date, markup: {},
    ...(drawing.fileId ? {fileId: drawing.fileId} : {}),
    ...(drawing.sample ? {sample: true} : {}),
  }));
}

export function reviewWalk(walk, esc) {
  const s = walkSummary(walk);
  return `<p class="review-intro">Review <strong>${esc(walk.name)}</strong> before marking this visit complete.</p>
    <div class="review-counts"><span><strong>${s.drawings}</strong> Drawings</span><span><strong>${s.notes}</strong> Notes</span><span><strong>${s.media}</strong> Media</span></div>
    <div class="review-attention"><h3>Follow-up to keep in view</h3>
      <button type="button" data-review-view="issues"><span>Open findings</span><strong>${s.open}</strong><span>Review →</span></button>
      <button type="button" data-review-view="checklists"><span>Unchecked checklist items</span><strong>${s.pending}</strong><span>Review →</span></button>
      <button type="button" data-review-view="checklists"><span>Failed checklist items</span><strong>${s.failed}</strong><span>Review →</span></button>
    </div><p class="muted">Completing this visit keeps outstanding items open. You can reopen the walk later. Download its report or a workspace backup for a separate copy.</p>
    <div class="dialog-actions"><button type="button" class="btn" data-cancel-dialog>Keep walking</button><button type="submit" class="btn primary">Complete walk</button></div>`;
}

export function walkNextSteps(walk, button) {
  const s = walkSummary(walk);
  if (walk.status === 'complete') return `<section class="visit-guide completed-guide" aria-label="Completed visit"><div><span class="eyebrow">VISIT COMPLETE</span><h2>Your walk record is ready</h2><p>Review the report, keep a backup, or return to the project for the next visit.</p></div><div class="guide-actions">${button('View walk report','open-report','file','primary')}${button('Back to project','back-project','folder')}</div></section>`;
  if (s.drawings + s.notes + s.media === 0) return `<section class="visit-guide" aria-label="Start documenting"><div><span class="eyebrow">READY WHEN YOU ARE</span><h2>Start with a plan or a field note</h2><p>Use the capture buttons for photos, video and audio. Everything stays with this visit.</p></div><div class="guide-actions">${button('Add drawings','upload-drawing','up')}${button('Write first note','new-note','note','primary')}</div></section>`;
  return `<section class="visit-guide" aria-label="Walk follow-up"><div><span class="eyebrow">FOLLOW-UP</span><h2>${s.open} open ${s.open === 1 ? 'finding' : 'findings'} · ${s.pending} unchecked items</h2><p>Keep the remaining work visible as you document this visit.</p></div><div class="guide-actions">${button('Review findings','review-findings','pin')}${button('View walk report','open-report','file')}</div></section>`;
}
