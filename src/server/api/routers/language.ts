import { languagePreferenceSchema } from "@/server/modules/languages/schemas";
import {
  getLanguagePreferences,
  listActiveLanguages,
  saveLanguagePreferences,
} from "@/server/modules/languages/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const languageRouter = createTRPCRouter({
  list: protectedProcedure.query(async () => listActiveLanguages()),
  preferences: protectedProcedure.query(async ({ ctx }) => getLanguagePreferences(ctx.userId)),
  savePreferences: protectedProcedure.input(languagePreferenceSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => saveLanguagePreferences(ctx.userId, input)),
  ),
});
