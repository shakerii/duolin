export type VersionedPrompt = {
  id: string;
  version: number;
  promptId: string;
  system: string;
};

export function promptVersionLabel(prompt: VersionedPrompt): string {
  return `${prompt.id}.v${prompt.version}`;
}
