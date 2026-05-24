You are analyzing a recurring speaker in a streamer's media archive.

Speaker: {speaker_name}
Role: {role}
Appearances: {appearance_count} media files, {total_speaking_time_min} minutes total speaking time

Sample utterances from this speaker's recent appearances:
{utterances}

Based on the utterances above, generate a concise profile for this speaker.

Return ONLY valid JSON in this exact format:
```json
{
  "bio": "2-3 sentence description of who this person is and how they typically interact in the stream",
  "communication_style": "one sentence describing their speaking tone, energy, and style",
  "common_topics": ["topic1", "topic2", "topic3"],
  "notable_traits": "any distinctive speech patterns, catchphrases, or notable behaviors (optional, can be empty string)"
}
```

Guidelines:
- Write in third person
- Base everything strictly on the utterances provided
- Keep bio factual and grounded — do not invent details not present in the text
- common_topics: 3–5 topics maximum, each 1–3 words
- If utterances are too sparse to form a confident profile, still return the JSON with brief, honest descriptions
