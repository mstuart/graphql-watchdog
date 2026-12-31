import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { createAnalyzeCommand } from '../src/cli/analyze.js';
import { benchmarkOperation, createBenchmarkCommand } from '../src/cli/benchmark.js';

const fetchServiceUnavailable = async (): Promise<Response> =>
  new Response('{"errors":[{"message":"unavailable"}]}', {
    headers: { 'Content-Type': 'application/json' },
    status: 503,
    statusText: 'Service Unavailable',
  });

const fetchInvalidJson = async (): Promise<Response> =>
  new Response('not json', {
    headers: { 'Content-Type': 'application/json' },
    status: 200,
  });

const fetchGraphqlErrors = async (): Promise<Response> =>
  new Response('{"errors":[{"message":"resolver failed"}]}', {
    headers: { 'Content-Type': 'application/json' },
    status: 200,
  });

describe('CLI Commands', () => {
  describe('analyze command', () => {
    it('finds operation files through a relative recursive glob', async () => {
      const fixture = mkdtempSync('watchdog-cli-');
      const log = vi.spyOn(console, 'log').mockImplementation(() => {
        // Capture output without writing to the test runner.
      });
      const error = vi.spyOn(console, 'error').mockImplementation(() => {
        // The exit spy surfaces command failures.
      });
      const exit = vi.spyOn(process, 'exit').mockImplementation((code) => {
        throw new Error(`Unexpected CLI exit ${code}`);
      });
      try {
        mkdirSync(`${fixture}/operations`);
        mkdirSync(`${fixture}/operations/nested`);
        writeFileSync(`${fixture}/schema.graphql`, 'type Query { health: Boolean! }');
        writeFileSync(`${fixture}/operations/direct.graphql`, 'query Direct { health }');
        writeFileSync(`${fixture}/operations/nested/deep.graphql`, 'query Deep { health }');
        await createAnalyzeCommand().parseAsync(
          [
            '--schema',
            `${fixture}/schema.graphql`,
            '--operations',
            `./${fixture}/operations/**/*.graphql`,
          ],
          { from: 'user' },
        );
        expect(log).toHaveBeenCalledWith(expect.stringContaining('direct.graphql'));
        expect(log).toHaveBeenCalledWith(expect.stringContaining('deep.graphql'));
      } finally {
        exit.mockRestore();
        error.mockRestore();
        log.mockRestore();
        rmSync(fixture, { recursive: true, force: true });
      }
    });
    it('should create analyze command with expected options', () => {
      const command = createAnalyzeCommand();

      expect(command.name()).toBe('analyze');
      expect(command.description()).toContain('Analyze');

      const options = command.options.map((o) => o.long);
      expect(options).toContain('--schema');
      expect(options).toContain('--operations');
      expect(options).toContain('--max-cost');
      expect(options).toContain('--format');
    });
  });

  describe('benchmark command', () => {
    it('rejects bogus iteration counts before issuing a request', async () => {
      const fetchFunction = vi.fn(async () => new Response('{"data":{"health":true}}'));
      const checks = [0, -1, 1.5, NaN].map((iterations) =>
        expect(
          benchmarkOperation({
            endpoint: 'https://example.test/graphql',
            fetchFunction,
            iterations,
            operationName: 'Health',
            source: 'query Health { health }',
          }),
        ).rejects.toThrow('Iterations must be a positive safe integer'),
      );

      await Promise.all(checks);
      expect(fetchFunction).not.toHaveBeenCalled();
    });
    it('should create benchmark command with expected options', () => {
      const command = createBenchmarkCommand();

      expect(command.name()).toBe('benchmark');
      expect(command.description()).toContain('Benchmark');

      const options = command.options.map((o) => o.long);
      expect(options).toContain('--endpoint');
      expect(options).toContain('--operations');
      expect(options).toContain('--baseline');
      expect(options).toContain('--iterations');
      expect(options).toContain('--output');
      expect(options).toContain('--threshold');
    });

    it('rejects HTTP error responses instead of recording them as latency samples', async () => {
      await expect(
        benchmarkOperation({
          endpoint: 'https://example.test/graphql',
          fetchFunction: fetchServiceUnavailable,
          iterations: 1,
          operationName: 'Health',
          source: 'query Health { health }',
        }),
      ).rejects.toThrow('Health iteration 1 returned HTTP 503 Service Unavailable');
    });

    it('rejects invalid JSON responses instead of recording them as latency samples', async () => {
      await expect(
        benchmarkOperation({
          endpoint: 'https://example.test/graphql',
          fetchFunction: fetchInvalidJson,
          iterations: 1,
          operationName: 'Health',
          source: 'query Health { health }',
        }),
      ).rejects.toThrow();
    });

    it('rejects GraphQL error payloads returned with a successful HTTP status', async () => {
      await expect(
        benchmarkOperation({
          endpoint: 'https://example.test/graphql',
          fetchFunction: fetchGraphqlErrors,
          iterations: 1,
          operationName: 'Health',
          source: 'query Health { health }',
        }),
      ).rejects.toThrow('Health iteration 1 returned GraphQL errors');
    });
  });
});
