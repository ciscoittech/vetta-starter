import { Type } from "typebox";
import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import { runAllChecks } from "./checks.js";
export default defineToolPlugin({
    id: "humanizer",
    name: "Humanizer",
    description: "Static rubric checking for AI tells in application materials.",
    tools: (tool) => [
        tool({
            name: "check_humanization",
            description: "Run six mechanical checks on text to detect AI tells. " +
                "Checks banned phrases, sentence length variance, passive voice, " +
                "em dash frequency, filler words, and paragraph variance. " +
                "Returns a score (0-100), pass/fail verdict, and specific feedback.",
            parameters: Type.Object({
                text: Type.String({
                    description: "The text to check for AI tells",
                }),
                min_score: Type.Optional(Type.Number({
                    description: "Minimum score to pass (default 60)",
                })),
            }),
            execute: async ({ text, min_score }) => {
                const threshold = min_score || 60;
                return runAllChecks(text, threshold);
            },
        }),
    ],
});
