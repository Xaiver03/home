import { describe, expect, it } from 'vitest';
import { chapterOffset, storyPosition } from '../src/lib/storyPosition.js';

describe('灯下故事', () => {
  it('桌面和手机跳转后按相反方向滚动，仍能回到同一章', () => {
    for (const distance of [1867, 2240]) {
      for (const i of [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
        const offset = Math.round(chapterOffset(i, distance, 5));
        expect(storyPosition(offset, distance, 5).chapter).toBe(i);
      }
    }
  });

  it('越过故事两端和布局未就绪时，保持有效章节', () => {
    expect(storyPosition(-100, 200, 5)).toEqual({ progress: 0, chapter: 0 });
    expect(storyPosition(300, 200, 5)).toEqual({ progress: 1, chapter: 4 });
    expect(storyPosition(0, 0, 5)).toEqual({ progress: 0, chapter: 0 });
    expect(chapterOffset(0, 0, 1)).toBe(0);
  });
});
