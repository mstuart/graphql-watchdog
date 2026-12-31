import { readFileSync } from 'node:fs';
import { Command } from 'commander';
import { buildSchema, parse } from 'graphql';
import { analyzeCost } from '../cost/analyzer.js';
import { formatCostBreakdown } from '../reporter/terminal.js';
import { formatCostAsJson } from '../reporter/json.js';
import { findOperationFiles } from './operation-files.js';
import type { CostConfig } from '../types/index.js';

export const createAnalyzeCommand = (): Command => {
  const command = new Command('analyze');
  return command
    .description('Analyze GraphQL operations for cost')
    .requiredOption('--schema <path>', 'Path to GraphQL schema SDL file')
    .requiredOption('--operations <glob>', 'Glob pattern for .graphql operation files')
    .option('--max-cost <number>', 'Maximum allowed query cost', Number.parseInt)
    .option('--default-list-multiplier <number>', 'Default list multiplier', Number.parseInt)
    .option('--format <format>', 'Output format (terminal|json)', 'terminal')
    .action(async (options) => {
      // eslint-disable-next-line unicorn/try-complexity -- The CLI boundary reports all command failures consistently.
      try {
        const schemaSource = readFileSync(options.schema, 'utf-8');
        const schema = buildSchema(schemaSource);

        const files = findOperationFiles(options.operations);

        if (files.length === 0) {
          console.error('No operation files found matching:', options.operations);
          process.exit(1);
        }

        const costConfig: CostConfig = {
          defaultListMultiplier: options.defaultListMultiplier,
          maxCost: options.maxCost,
        };

        let hasExceeded = false;

        for (const file of files) {
          const source = readFileSync(file, 'utf-8');
          const document = parse(source);
          const breakdown = analyzeCost(document, schema, costConfig);

          if (breakdown.exceeds) {
            hasExceeded = true;
          }

          console.log(`\n--- ${file} ---`);
          console.log(
            options.format === 'json'
              ? formatCostAsJson(breakdown)
              : formatCostBreakdown(breakdown),
          );
        }

        if (hasExceeded) {
          process.exit(1);
        }
      } catch (error) {
        console.error('Error:', (error as Error).message);
        process.exit(1);
      }
    });
};
