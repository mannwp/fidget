import { skill, skillDigest } from "@/data/guide";
import { site } from "@/data/source";

export const GET = () =>
  Response.json({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [{ ...skill, type: "skill-md", url: `${site}/.well-known/agent-skills/${skill.name}/SKILL.md`, digest: skillDigest }],
  });
