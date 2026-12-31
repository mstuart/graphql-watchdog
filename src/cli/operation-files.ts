import { globSync, statSync } from 'node:fs';

export const findOperationFiles = (pattern: string): string[] =>
  pattern.includes('*')
    ? globSync(pattern).filter((file) => statSync(file, { throwIfNoEntry: false })?.isFile())
    : [pattern];
