export function areVisibleAnswersOpen(openIds: ReadonlySet<string>, visibleIds: string[]) {
  return visibleIds.length > 0 && visibleIds.every((id) => openIds.has(id));
}

export function toggleVisibleAnswers(openIds: ReadonlySet<string>, visibleIds: string[]) {
  const next = new Set(openIds);
  const close = areVisibleAnswersOpen(openIds, visibleIds);
  for (const id of visibleIds) {
    if (close) next.delete(id);
    else next.add(id);
  }
  return next;
}
