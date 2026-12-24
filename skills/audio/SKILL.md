# Audio skill

Practical rules for TTS, STT, pronunciation, and audio storage.

## When to use

Read this before adding playback, recording, transcription, or pronunciation scoring.

## Provider abstractions

- `TTSProvider.synthesize`
- `STTProvider.transcribe`
- Pronunciation/speech analysis is a separate capability. Do not fake it with transcript text.

Check capabilities explicitly. A text LLM is not a pronunciation evaluator.

## Text-to-speech

Use TTS for:

- pronunciation examples
- listening exercises
- sentence playback
- interviewer speech
- listening comprehension cards

Support voice and locale configuration.

Cache generated audio by stable keys:

- normalized text
- language/locale
- voice
- provider/model
- speed/format if applicable

Store bytes in object/local storage, not Redis. Redis may store asset metadata or lookup keys.

## Speech-to-text

Use STT for speaking exercises, interview responses, oral assessment, and pronunciation practice.

Persist:

- original audio asset reference
- transcript
- language
- provider/model
- transcript confidence
- timestamps / duration

Transcript confidence is not pronunciation confidence.

## Pronunciation evaluation

Do not evaluate pronunciation from transcript text alone.

Where a speech-analysis provider is available, consider:

- phoneme accuracy
- word stress
- intonation
- rhythm
- fluency
- speech clarity

If audio analysis is unavailable, omit pronunciation scores and say so. Do not invent them.

## Storage and access

- `AudioAsset` records owner, purpose, storage key, mime type, duration, createdAt
- Authorize access: a user may read their own recordings and shared prompt audio they are allowed to hear
- Validate uploads: mime type, size, duration
- Support deletion and retention policies
- Do not put private recordings on public URLs without signed, expiring access

## UX

- Provide playback controls for listening items
- Show recording state, upload progress, and transcription errors
- Keep interview audio turn-based in the first implementation

## Checklist

- [ ] Audio bytes not stored in Redis
- [ ] TTS cache key includes voice/locale
- [ ] Original audio retained with transcript metadata
- [ ] Pronunciation omitted unless audio analysis ran
- [ ] Access control on private audio
