# Requirements Document

## Introduction

Ghost Voltage is the small guide that appears in both Sentinel apps. This spec describes one new shared package, `packages/ghost-voltage` (workspace name `@sentinel/ghost-voltage`). It holds the Ghost Voltage drawing and its speech bubble row, one Audio state and one Audio switch for the sound cues and the voice, and one pill that names the current app and links to the other. Both apps read the same package, so they look and sound like one product.

No app uses the package until part 2 of this job. In part 2, Midnight Code Hunt moves onto it. Audio is On at every load and is kept in memory only. It is written to no storage, so a reload starts On again.

The package holds no app name, no code-book word, no fixed on-screen label, and no color or font value. Each host passes its own words and sets the --ghost-* tokens the stylesheet reads.

This document holds requirements only. It has no design, no task list, and no code.

## Founder Decisions Recorded

Eddie Baxter, Sentinel Learning Inc., November 30, 2026, 2:41 PM: "yes to all 18"

This package carries out two of the eighteen list items that Claude proposed and the founder approved. They are described here in plain words, not quoted as the founder's words:

- Item 2: one shared Ghost Voltage package used by both apps.
- Item 3: one "Audio" switch that replaces the Sound switch and the Voice switch. It is On at every load, kept in memory only, first in the Tab order, and it mutes both the sound cues and the voice.

The founder's guardrail on the voice, word for word: "keep the faster Voice rate subtle (around 1.05x to 1.1x) so code section numbers stay crisp and easy to follow on the YouTube demo."

VOICE_RATE stays 1.08, as merged earlier. It lies inside the range of 1.05 to 1.1.

## Glossary

- **Ghost Voltage**: the small drawing of a ghost in a hard hat that guides the reader. It is called "it" or by name.
- **Guide row**: the drawing, its name, and a speech bubble that the host supplies.
- **Audio**: one state that covers both the sound cues and the voice.
- **Audio switch**: the one checkbox switch that turns Audio On or Off.
- **Sound cue**: one short tone made by the sound engine.
- **Voice**: the browser's own speech synthesis, with no network and no audio file.
- **Host**: an app that uses the package. It supplies every word and sets every token.
- **Pill**: the small row that names the current app and links to the other app.
- **Token**: a CSS custom property named --ghost-*, set by the host.

## Requirements

### Requirement 1: The Package

**User Story:** As a developer, I want one shared package for the guide, so that both apps share one source.

#### Acceptance Criteria

1. THE package SHALL be named `@sentinel/ghost-voltage`, be private, be of type module, and export its entry from `./src/index.ts`.
2. THE package SHALL ask only for the same react peer version as the shared rung package, and SHALL have no dependencies field.
3. THE package SHALL pin each dev package at the version the shared rung package pins.
4. THE package SHALL have the scripts typecheck, check:boundary, test, and verify.
5. THE package SHALL be checked by the test labeled GV-8.

### Requirement 2: The Drawing

**User Story:** As a reader, I want a friendly guide drawing that stays out of the way of assistive technology, so that the words carry the meaning.

#### Acceptance Criteria

1. THE drawing SHALL have four moods: idle, happy, sass, and proud.
2. WHEN no mood is given, THE drawing SHALL show idle.
3. THE drawing SHALL be an svg with the class gv-ghost, a data-mood attribute, aria-hidden "true", focusable "false", and no text.
4. WHEN the mood is happy or proud, THE drawing SHALL show sparks, and for no other mood.
5. THE drawing SHALL be checked by the test labeled GV-1.

### Requirement 3: The Guide and Its Bubble

**User Story:** As a host, I want the guide next to its name and a bubble I supply, so that each app can say its own words.

#### Acceptance Criteria

1. THE guide row SHALL take a mood, a line, a name, an optional class, and the bubble as children.
2. THE guide row SHALL show the name from the host, hidden from assistive technology, above the bubble.
3. WHEN the line is the same on a later draw, THE guide row SHALL keep the same drawing.
4. WHEN the line changes, THE guide row SHALL draw a new drawing, so that it bobs once.
5. THE guide row SHALL be checked by the test labeled GV-2.

### Requirement 4: One Audio State

**User Story:** As a reader, I want one setting for all sound, so that I can mute everything at once.

#### Acceptance Criteria

1. WHEN a screen has no provider, THE Audio state SHALL be Off, unable to speak, and every call SHALL do nothing.
2. WHEN the provider loads, THE Audio state SHALL be On, and SHALL be kept in memory only, with no storage read or write.
3. WHILE Audio is On, THE provider SHALL play sound cues and speak lines at the rate VOICE_RATE, which is 1.08.
4. WHILE Audio is Off, THE provider SHALL play no cue and speak no line, unless a line is forced.
5. WHEN the first press or key arrives while Audio is On, THE provider SHALL unlock the sound engine once.
6. WHEN Audio is turned On, THE provider SHALL unlock the sound engine and speak the ready line the host supplied, if any.
7. WHEN Audio is turned Off or the provider unmounts, THE provider SHALL cancel any speech.
8. IF the browser cannot speak or a speech call fails, THEN THE provider SHALL stay quiet and SHALL not throw.
9. THE Audio state SHALL be checked by the test labeled GV-3.
10. THE Audio state SHALL offer `busy()`; it SHALL return true only while Audio is On and the browser is speaking a line or holds one waiting, and false at every other time, and it SHALL never throw; GV-3 checks it (founder change of Dec 1, 2026, job W2).

### Requirement 5: The Audio Switch

**User Story:** As a reader, I want one switch named by the app, so that I can find it first and use it easily.

#### Acceptance Criteria

1. THE Audio switch SHALL be one checkbox with the role switch, named by the label the host supplies.
2. THE Audio switch SHALL show the host's On word or Off word beside the box, hidden from assistive technology.
3. WHEN the switch is clicked, THE Audio state SHALL change for both the sound cues and the voice.
4. THE Audio switch SHALL be checked by the test labeled GV-4.

### Requirement 6: The Two-App Pill

**User Story:** As a reader, I want to move between the two apps, so that I can use both.

#### Acceptance Criteria

1. THE pill SHALL show the current app as a span with aria-current "page".
2. THE pill SHALL show each other app that has an address as a link to that address.
3. WHEN no other app has an address, THE pill SHALL render nothing.
4. THE pill SHALL be checked by the test labeled GV-5.

### Requirement 7: The Stylesheet

**User Story:** As a designer, I want each app to set the look, so that the package holds no color or font value.

#### Acceptance Criteria

1. THE stylesheet SHALL read only seven tokens: --ghost-ink, --ghost-night, --ghost-live, --ghost-glow, --ghost-muted, --ghost-edge, and --ghost-font-name.
2. THE stylesheet SHALL hold no fallback inside var(), no color literal, and no font name.
3. THE stylesheet SHALL hold exactly one keyframes rule, named gv-bob, run once, and no transition and no loop.
4. WHEN reduced motion is asked for, THE stylesheet SHALL set the drawing animation to none.
5. THE stylesheet SHALL be checked by the test labeled GV-6.

### Requirement 8: The Boundary

**User Story:** As a maintainer, I want a scan that keeps the package free of app and code-book words, so that it stays shared.

#### Acceptance Criteria

1. THE scan SHALL report a color or font literal, a token fallback, and a token that is not a --ghost token.
2. THE scan SHALL report a network word, browser storage, an image, an outside address, a live region, and any motion other than the one bob.
3. THE scan SHALL report an import other than react or a path inside the package.
4. THE scan SHALL report an exported name that holds an app or code-book word.
5. THE scan SHALL be checked by the test labeled GV-7.

## How the Apps Adopt the Package

In part 2, Midnight Code Hunt moves to the package. Its own spec records which earlier requirements the Audio switch overrides: trail-rung Requirement 4 on the Sound switch, and Midnight Code Hunt Requirement 23 on Voice. Dead Circuit Check adopts the package in job A2b.
