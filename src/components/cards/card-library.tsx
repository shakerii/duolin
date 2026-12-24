"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useTRPC } from "@/trpc/client";

const GENERATEABLE_TYPES = ["MULTIPLE_CHOICE", "FILL_IN_THE_BLANK", "SHORT_ANSWER"] as const;

export function CardLibrary() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const profileQuery = useQuery(trpc.user.profile.queryOptions());
  const typesQuery = useQuery(trpc.card.types.queryOptions());
  const skillsQuery = useQuery(trpc.skill.taxonomy.queryOptions());
  const topicsQuery = useQuery(trpc.topic.catalog.queryOptions());

  const languages = profileQuery.data?.targetLanguages ?? [];
  const defaultLanguageId = languages.find((language) => language.isPrimary)?.id ?? languages[0]?.id ?? "";

  const [languageId, setLanguageId] = useState("");
  const [cardType, setCardType] = useState("");
  const [skillId, setSkillId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [difficultyMin, setDifficultyMin] = useState("");
  const [difficultyMax, setDifficultyMax] = useState("");
  const [query, setQuery] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const selectedLanguageId = languageId || defaultLanguageId;

  const searchInput = useMemo(
    () => ({
      languageId: selectedLanguageId,
      cardType: cardType || undefined,
      skillId: skillId || undefined,
      topicId: topicId || undefined,
      difficultyMin: difficultyMin === "" ? undefined : Number(difficultyMin),
      difficultyMax: difficultyMax === "" ? undefined : Number(difficultyMax),
      query: query.trim() || undefined,
      take: 20,
    }),
    [selectedLanguageId, cardType, skillId, topicId, difficultyMin, difficultyMax, query],
  );

  const searchQuery = useQuery({
    ...trpc.card.search.queryOptions({
      languageId: searchInput.languageId,
      cardType: searchInput.cardType as
        | "MULTIPLE_CHOICE"
        | "FILL_IN_THE_BLANK"
        | "SHORT_ANSWER"
        | "SENTENCE_CORRECTION"
        | "SENTENCE_CONSTRUCTION"
        | "TRANSLATION"
        | "READING"
        | "LISTENING"
        | "WRITING"
        | "SPEAKING"
        | "PRONUNCIATION"
        | "VOCABULARY"
        | "SCENARIO_ROLEPLAY"
        | "CONVERSATION_COMPLETION"
        | "ERROR_IDENTIFICATION"
        | undefined,
      skillId: searchInput.skillId,
      topicId: searchInput.topicId,
      difficultyMin: searchInput.difficultyMin,
      difficultyMax: searchInput.difficultyMax,
      query: searchInput.query,
      take: searchInput.take,
    }),
    enabled: Boolean(selectedLanguageId),
  });

  const jobQuery = useQuery({
    ...trpc.card.generationJob.queryOptions({ jobId: jobId ?? "" }),
    enabled: Boolean(jobId),
    refetchInterval: (current) => {
      const status = current.state.data?.status;
      return status === "PENDING" || status === "RUNNING" ? 1500 : false;
    },
  });

  const generateMutation = useMutation(
    trpc.card.findOrGenerate.mutationOptions({
      onSuccess: async (result) => {
        setGenerationError(null);
        if (result.job) {
          setJobId(result.job.id);
        }
        await queryClient.invalidateQueries(trpc.card.search.queryFilter());
      },
      onError: (error) => {
        setGenerationError(error.message);
      },
    }),
  );

  useEffect(() => {
    if (jobQuery.data?.status === "SUCCEEDED") {
      void queryClient.invalidateQueries(trpc.card.search.queryFilter());
    }
  }, [jobQuery.data?.status, queryClient, trpc.card.search]);

  if (profileQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading library…</p>;
  }

  if (profileQuery.error) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load your languages.</p>;
  }

  if (!selectedLanguageId) {
    return <p className="text-sm text-muted-foreground">Choose a target language to browse the card library.</p>;
  }

  const generateable =
    !cardType || GENERATEABLE_TYPES.includes(cardType as (typeof GENERATEABLE_TYPES)[number]);

  return (
    <div className="space-y-6">
      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="library-language">Language</Label>
          <Select
            id="library-language"
            value={selectedLanguageId}
            onChange={(event) => setLanguageId(event.target.value)}
          >
            {languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="library-type">Card type</Label>
          <Select id="library-type" value={cardType} onChange={(event) => setCardType(event.target.value)}>
            <option value="">All types</option>
            {(typesQuery.data ?? []).map((type) => (
              <option key={type.cardType} value={type.cardType}>
                {type.cardType.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="library-skill">Skill</Label>
          <Select id="library-skill" value={skillId} onChange={(event) => setSkillId(event.target.value)}>
            <option value="">All skills</option>
            {(skillsQuery.data ?? []).map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="library-topic">Topic</Label>
          <Select id="library-topic" value={topicId} onChange={(event) => setTopicId(event.target.value)}>
            <option value="">All topics</option>
            {(topicsQuery.data ?? []).map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="library-difficulty-min">Minimum difficulty</Label>
          <Input
            id="library-difficulty-min"
            type="number"
            min={0}
            max={10}
            value={difficultyMin}
            onChange={(event) => setDifficultyMin(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="library-difficulty-max">Maximum difficulty</Label>
          <Input
            id="library-difficulty-max"
            type="number"
            min={0}
            max={10}
            value={difficultyMax}
            onChange={(event) => setDifficultyMax(event.target.value)}
          />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="library-query">Search</Label>
          <Input
            id="library-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Scenario, instructions, or tag"
          />
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={!generateable || generateMutation.isPending}
          onClick={() => {
            generateMutation.mutate({
              languageId: selectedLanguageId,
              cardType: (GENERATEABLE_TYPES.includes(cardType as (typeof GENERATEABLE_TYPES)[number])
                ? cardType
                : "MULTIPLE_CHOICE") as (typeof GENERATEABLE_TYPES)[number],
              skillId: skillId || undefined,
              topicId: topicId || undefined,
              difficulty: difficultyMin === "" ? 4 : Number(difficultyMin),
              minCandidates: 1,
            });
          }}
        >
          {generateMutation.isPending ? "Checking library…" : "Find or generate cards"}
        </Button>
        <p className="text-sm text-muted-foreground">
          The library is searched first. New cards are generated only when no suitable approved card exists.
        </p>
      </div>

      {generationError ? (
        <p className="text-sm text-amber-700 dark:text-amber-300">{generationError}</p>
      ) : null}
      {jobQuery.data && (jobQuery.data.status === "PENDING" || jobQuery.data.status === "RUNNING") ? (
        <p className="text-sm text-muted-foreground">Generating cards… keep the worker process running.</p>
      ) : null}
      {jobQuery.data?.status === "FAILED" ? (
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Generation failed{jobQuery.data.error ? `: ${jobQuery.data.error}` : "."}
        </p>
      ) : null}
      {jobQuery.data?.status === "SUCCEEDED" ? (
        <p className="text-sm text-muted-foreground">Library updated with validated cards.</p>
      ) : null}

      {searchQuery.isLoading ? <p className="text-sm text-muted-foreground">Searching approved cards…</p> : null}
      {searchQuery.error ? (
        <p className="text-sm text-amber-700 dark:text-amber-300">Could not search the card library.</p>
      ) : null}

      {searchQuery.data && searchQuery.data.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No approved cards match these filters. Generate a small batch to fill the library.
        </p>
      ) : null}

      <ul className="space-y-3">
        {(searchQuery.data?.items ?? []).map((card) => (
          <li key={card.id} className="rounded-md border border-border px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{card.cardType.replaceAll("_", " ").toLowerCase()}</Badge>
              <Badge>Difficulty {card.difficulty}</Badge>
              <Badge>{card.generationSource.toLowerCase()}</Badge>
            </div>
            <p className="mt-2 font-medium">{card.prompt}</p>
            {card.scenario ? <p className="mt-1 text-sm text-muted-foreground">{card.scenario}</p> : null}
            <p className="mt-2 text-sm text-muted-foreground">
              {card.skills.map((skill) => skill.name).join(", ") || "No skill tags"}
              {card.topics.length ? ` · ${card.topics.map((topic) => topic.name).join(", ")}` : ""}
            </p>
            {GENERATEABLE_TYPES.includes(card.cardType as (typeof GENERATEABLE_TYPES)[number]) ? (
              <Link
                href={`/learn?cardId=${card.id}`}
                className="mt-3 inline-flex text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                Practice this card
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
