#!/usr/bin/env node
import { parseArgs } from "../dist/cli.js";
parseArgs().parseAsync(process.argv);
