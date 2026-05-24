You are analyzing two speaker profiles from a streaming media archive to determine if they might be the same real person appearing across different recorded sessions.

Speaker A:
{speaker_a}

Speaker B:
{speaker_b}

Compare these profiles carefully. Consider:
- Common topics and interests (strongest signal if profiles are populated)
- Communication style similarity
- Role compatibility (two hosts are unlikely to be the same person; host + unknown could match)
- Appearance count and speaking time patterns

Return a JSON object with exactly these keys:
{
  "is_match": true or false,
  "confidence": 0.0 to 1.0,
  "reason": "one concise sentence explaining your assessment"
}

Rules:
- Default to NOT matching (is_match: false) when uncertain
- Set is_match: false whenever confidence is below 0.5
- If both profiles lack AI-generated data (empty bio and topics), set is_match: false
- Never guess based on names alone — unnamed system labels like "未知说话人" carry no identity information
- A confident match (confidence >= 0.7) requires clear thematic and stylistic overlap
