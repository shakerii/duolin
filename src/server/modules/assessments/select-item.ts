import {
  DIAGNOSTIC_TOP_LEVEL_SKILLS,
  type DiagnosticTopLevelSkill,
} from "./diagnostic-item";

export type DiagnosticCandidate = {
  cardId: string;
  topLevelSkill: DiagnosticTopLevelSkill;
  difficulty: number;
  topicSlug: string | null;
};

export type DiagnosticSelectionState = {
  usedCardIds: readonly string[];
  skillCounts: Record<DiagnosticTopLevelSkill, number>;
  lastScoreBySkill: Partial<Record<DiagnosticTopLevelSkill, number>>;
  usedTopics: readonly string[];
};

export function emptySkillCounts(): Record<DiagnosticTopLevelSkill, number> {
  return {
    speaking: 0,
    writing: 0,
    reading: 0,
    listening: 0,
  };
}

export function selectNextDiagnosticItem(
  candidates: readonly DiagnosticCandidate[],
  state: DiagnosticSelectionState,
): DiagnosticCandidate | null {
  const unused = candidates.filter((candidate) => !state.usedCardIds.includes(candidate.cardId));
  if (unused.length === 0) {
    return null;
  }

  const availableSkills = new Set(unused.map((candidate) => candidate.topLevelSkill));
  const nextSkill = pickNextSkill(state.skillCounts, availableSkills);
  const skillPool = unused.filter((candidate) => candidate.topLevelSkill === nextSkill);
  const pool = skillPool.length > 0 ? skillPool : unused;
  const targetDifficulty = targetDifficultyForSkill(nextSkill, state.lastScoreBySkill[nextSkill]);

  return [...pool].sort((left, right) => {
    const difficultyDelta =
      Math.abs(left.difficulty - targetDifficulty) - Math.abs(right.difficulty - targetDifficulty);
    if (difficultyDelta !== 0) {
      return difficultyDelta;
    }

    const leftTopicUsed = left.topicSlug ? state.usedTopics.includes(left.topicSlug) : false;
    const rightTopicUsed = right.topicSlug ? state.usedTopics.includes(right.topicSlug) : false;
    if (leftTopicUsed !== rightTopicUsed) {
      return leftTopicUsed ? 1 : -1;
    }

    return left.cardId.localeCompare(right.cardId);
  })[0] ?? null;
}

function pickNextSkill(
  counts: Record<DiagnosticTopLevelSkill, number>,
  availableSkills: Set<DiagnosticTopLevelSkill>,
): DiagnosticTopLevelSkill {
  const skills = DIAGNOSTIC_TOP_LEVEL_SKILLS.filter((skill) => availableSkills.has(skill));
  return [...skills].sort((left, right) => {
    if (counts[left] !== counts[right]) {
      return counts[left] - counts[right];
    }
    return DIAGNOSTIC_TOP_LEVEL_SKILLS.indexOf(left) - DIAGNOSTIC_TOP_LEVEL_SKILLS.indexOf(right);
  })[0]!;
}

function targetDifficultyForSkill(skill: DiagnosticTopLevelSkill, lastScore?: number): number {
  void skill;
  if (lastScore === undefined) {
    return 5;
  }
  if (lastScore >= 0.75) {
    return 7;
  }
  if (lastScore <= 0.4) {
    return 3;
  }
  return 5;
}
