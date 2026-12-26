# UI/UX skill

Practical rules for Duolin’s interface.

## When to use

Read this before adding pages, components, or visual patterns.

## Product feel

Clean, modern, calm, focused. Professional SaaS quality.

Do **not** build a childish Duolingo-style interface. Avoid mascots, loud gamification, excessive gradients, decorative clutter, and unnecessary animation.

Visual direction:

- minimalist layout
- clean typography
- generous whitespace
- subtle shadows
- soft borders
- consistent spacing
- restrained accent color
- excellent dark mode
- responsive layouts

Prioritize usability over visual complexity.

## Stack conventions

- Tailwind CSS
- shadcn/ui components, customized consistently
- Lucide icons
- React Hook Form + Zod for forms
- Server Components by default
- Client Components only for interactivity

Put primitives in `src/components/ui`. Feature components live in domain folders (`learning`, `cards`, `dashboard`, `skills`, `interview`, `forms`, `layout`).

## Navigation

Primary app nav:

- Dashboard
- Learn
- Explore
- Skills
- Goals
- Interview
- History
- Settings

If a destination is not implemented, either omit it or mark it unavailable. Do not ship buttons that do nothing. Learn and Explore are available. Interview and History remain unavailable until those phases land.

## Screen guidance

### Dashboard

Show today’s recommendation, important weaknesses, improving skills, due reviews, activity consistency, goal progress, recent activity, and interview entry.

Do not turn the dashboard into a dense analytics wall.

Current Dashboard slice: today’s recommendation with an explainable reason, important weaknesses, improving skills, due reviews, in-app notifications, recent activity, and goal-progress estimates. Interview entry stays unavailable.

### Learning

One focused activity:

- question, context, difficulty, skill, topic
- answer input, optional hints, submit

After submit, stay in flow:

- evaluation
- mistakes and correction
- concept explanation offer
- reminder request
- next activity

Do not force multi-page navigation for a simple card.

Current Learn slice: render the card, optional hint, submit, then show evaluation, attempt score, dimension scores, detected errors, suggested corrections, stored card explanation, an optional concept explanation, the next review schedule, a reminder request, recommendation reason, and next card. Teaching supports simple, detailed, more examples, preferred-language, original-language, and a short concept check. Show loading, empty, and error states. Keep the UI focused on one card.

### Skills

Show estimated ability, confidence, trend, evidence, recent mistakes, recommended practice, history.

Label estimates as estimates.

Current Skills slice: skill estimates plus active weakness hypotheses. Each hypothesis opens an explanation with supporting attempts, conflicting evidence, status history, and optional interpretation.

### Goals

Show each goal separately. Exam goals show unofficial practice estimates.

Current Goals slice: per-goal skill coverage, related weaknesses, recent practice, framework version, unofficial estimates, optional target date, and custom rubric editing. Goal selection and topics remain on the same page.

### Interview

Conversation layout: interviewer messages, learner responses, audio controls when available, progress, session controls.

## States

Every interactive view needs:

- loading
- empty
- error
- success

Use skeletons or calm placeholders, not layout jumps.

## Accessibility

- keyboard navigation
- accessible names/labels
- visible focus states
- sufficient contrast
- screen-reader-friendly controls
- responsive layouts including mobile

## Copy and honesty

- Do not claim official exam scores
- Do not present skill numbers as proven proficiency
- Prefer direct, adult language

## Checklist

- [ ] Dark mode still readable
- [ ] Interactive elements work or are marked unavailable
- [ ] Loading and error states exist
- [ ] No `any` in component props
- [ ] Domain logic is not inside the component
