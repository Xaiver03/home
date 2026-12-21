export function storyPosition(offset, distance, count) {
  const progress = distance > 0 ? Math.min(1, Math.max(0, offset / distance)) : 0;
  return { progress, chapter: Math.round(progress * (count - 1)) };
}

export function chapterOffset(chapter, distance, count) {
  return count > 1 ? (distance * chapter) / (count - 1) : 0;
}
