# TYPE PROMPT: flashcards (one deck per chapter)

- 20-30 cards. One fact, word, idiom or formula per card; the back is at most two lines.
- Card: `{front:{en,hi}, back:{en,hi}}`. Table `flashcard_decks`: slug `deck-icg-cgcat-<chapter-slug>`, exam_id,
  title, subject, category (check allowed values in the table first), cards_json, is_published=false.
- Check the table exists in the live database before starting.
