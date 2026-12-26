import { formatBytes } from './format-bytes';

describe('formatBytes', () => {
  it('pasa a GB con un decimal, o a MB si es menos de 1 GB', () => {
    expect(formatBytes(1_300_000_000)).toBe('1,3 GB');
    expect(formatBytes(4_000_000_000)).toBe('4 GB');
    expect(formatBytes(312_400_000)).toBe('312 MB');
  });
});
