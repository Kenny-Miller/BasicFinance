import { buildPaginationNumberWindow } from './pagination';

describe('buildPaginationNumberWindow', () => {
  it('should show every page when there are no more than the maximum', () => {
    expect(buildPaginationNumberWindow(5, 1)).toEqual([1, 2, 3, 4, 5]);
  });

  it('should put gaps on both sides of the current page in the middle', () => {
    expect(buildPaginationNumberWindow(100, 50)).toEqual([1, null, 49, 50, 51, null, 100]);
  });

  it('should omit the leading gap near the start', () => {
    expect(buildPaginationNumberWindow(100, 1)).toEqual([1, 2, null, 100]);
    expect(buildPaginationNumberWindow(100, 3)).toEqual([1, 2, 3, 4, null, 100]);
  });

  it('should omit the trailing gap near the end', () => {
    expect(buildPaginationNumberWindow(100, 99)).toEqual([1, null, 98, 99, 100]);
    expect(buildPaginationNumberWindow(100, 98)).toEqual([1, null, 97, 98, 99, 100]);
  });

  it('should widen the window around the current page for a larger maximum', () => {
    expect(buildPaginationNumberWindow(100, 50, 7)).toEqual([
      1,
      null,
      48,
      49,
      50,
      51,
      52,
      null,
      100,
    ]);
  });

  it('should show only the current page between the ends for a maximum of three', () => {
    expect(buildPaginationNumberWindow(100, 50, 3)).toEqual([1, null, 50, null, 100]);
  });
});
