#!/usr/bin/env node

import { Command } from 'commander';
import { startServer } from '../server/app.js';

const program = new Command();

program
  .name('gitdiff')
  .description('Git Branch Diff Explorer')
  .requiredOption('-g, --git-folder <folder>', 'Git repo path')
  .option('-p, --port <port>', 'Port', 3000);

program.parse();

const opts = program.opts();

startServer(opts.gitFolder, opts.port);