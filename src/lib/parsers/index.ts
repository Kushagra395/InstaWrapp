import type { z } from "zod";

/**
 * JSON parsing and schema validation module boundary.
 *
 * Future chunks will register Zod schemas for Instagram data-download JSON
 * files (posts, likes, comments, stories, followers) and normalize encodings.
 */

export interface ParsedExportEnvelope<TData> {
  readonly sourceFile: string;
  readonly recordCount: number;
  readonly data: TData;
}

export interface ExportParserPort<TSchema extends z.ZodType> {
  readonly schema: TSchema;
  parse(rawInput: unknown, sourceFile: string): ParsedExportEnvelope<z.infer<TSchema>>;
}
