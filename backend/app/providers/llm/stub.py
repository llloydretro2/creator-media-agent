from .base import LLMProvider


class StubLLMProvider(LLMProvider):
    """
    Returns fixed fake summary data for pipeline testing without an API key.
    Output matches the exact schema expected by the summarizer service.
    """

    def summarize_media(self, payload: dict) -> dict:
        return {
            "title": "精彩排位赛直播片段",
            "archive_title": "排位-精彩操作-队友互动",
            "short_summary": "主播与队友进行了一局紧张的排位赛，期间有多次精彩操作和搞笑互动。",
            "detailed_summary": (
                "在这段素材中，主播和队友展开了一局排位对战。"
                "开局阶段双方积极沟通战术，中期出现了一次引发全场爆笑的操作失误，"
                "队友随即进行了反驳，形成了轻松愉快的互动氛围。"
                "整体节奏紧凑，适合作为日常剪辑素材使用。"
            ),
            "tags": ["排位赛", "团队配合", "精彩操作", "搞笑互动"],
            "topics": ["游戏战术", "队友关系", "搞笑时刻"],
            "clip_worthy_score": 0.76,
            "clip_worthy_reason": "包含自然的队友互动和轻松的爆笑时刻，适合剪辑成日常 highlight。",
        }

    def extract_interactions(self, payload: dict) -> dict:
        # TODO Phase 5
        return {"interactions": []}

    def generate_titles(self, payload: dict) -> dict:
        # TODO Phase 5
        return {"titles": ["精彩排位赛直播片段"]}

    def update_speaker_profile(self, payload: dict) -> dict:
        # TODO Phase 5
        return {"profile_note_suggestion": "", "common_topics": [], "common_interaction_types": [], "confidence": 0.0}
