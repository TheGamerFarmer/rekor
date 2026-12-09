import { createTestEvenements } from './evenements.test-data';

describe('createTestEvenements', () => {
  it('assigns the expected relative dates while preserving event times', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));

    try {
      expect(createTestEvenements().map(({ id, date }) => [id, date])).toEqual([
        [1, '2026-12-02T18:00:00'],
        [2, '2026-12-04T09:00:00'],
        [3, '2026-12-10T20:00:00'],
        [4, '2026-12-12T20:00:00'],
        [5, '2026-12-14T10:00:00'],
        [6, '2026-12-16T20:00:00'],
        [7, '2026-12-21T17:00:00'],
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports a fixture without a configured date offset', () => {
    const get = vi.spyOn(Map.prototype, 'get').mockReturnValueOnce(undefined);

    try {
      expect(() => createTestEvenements()).toThrow('Missing date offset for event fixture 1');
    } finally {
      get.mockRestore();
    }
  });
});
