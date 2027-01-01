-- 0010_more_moods.sql
-- Two additions to "How are you feeling?":
--   1. "Sick" joins the list.
--   2. Your own feeling: mood = 'custom', with a short word and an emoji
--      you pick (e.g. "proud" 🦁). Friends see it like any mood you share.
-- Moods used to be fixed words only, so nothing from your journal could
-- leak through them. A custom feeling is free text, so it's kept to one
-- short line (24 characters), which reads as a feeling, not an entry.
-- Only adds things: existing moods are untouched.

begin;

alter table public.daily_moods
  -- The list, now with 'sick' and 'custom'. Must match MOODS in
  -- src/features/moods/moods.ts, plus 'custom' (a test checks).
  drop constraint daily_moods_mood_check,
  add constraint daily_moods_mood_check
    check (mood in ('happy', 'calm', 'grateful', 'tired', 'stressed',
                    'anxious', 'sad', 'angry', 'sick', 'custom')),

  add column custom_label text,
  add column custom_emoji text,

  -- A custom feeling has both a word and an emoji; a listed mood has
  -- neither.
  add constraint daily_moods_custom_check
    check ((mood = 'custom') = (custom_label is not null)
           and (custom_label is null) = (custom_emoji is null)),

  -- The word: 1-24 characters on one line, no spaces at the ends or
  -- doubled, no control characters (line breaks, tabs).
  add constraint daily_moods_custom_label_check
    check (char_length(custom_label) between 1 and 24
           and custom_label = btrim(custom_label)
           and custom_label !~ '\s\s'
           and custom_label !~ '[[:cntrl:]]'),

  -- The emoji: a few code points at most (skin tones and joined emoji like
  -- families use several), and no letters, digits or spaces. The app checks
  -- more strictly that it really is an emoji.
  add constraint daily_moods_custom_emoji_check
    check (char_length(custom_emoji) between 1 and 10
           and custom_emoji !~ '[[:alnum:][:space:][:cntrl:]]');

commit;
