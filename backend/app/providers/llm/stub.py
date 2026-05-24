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
        return {
            "interactions": [
                {
                    "interaction_type": "joke_reaction",
                    "start_time": 42.0,
                    "end_time": 68.0,
                    "participants": ["未知说话人 A", "未知说话人 B"],
                    "topic": "操作失误引发的调侃",
                    "tone": "lighthearted",
                    "summary": "说话人A操作出现失误，说话人B随即进行了轻松的吐槽，双方笑声不断。",
                    "evidence_text": "说话人B: 你这个操作是什么鬼？",
                    "evidence_utterance_ids": [],
                    "clip_worthy_score": 0.78,
                },
                {
                    "interaction_type": "question_answer",
                    "start_time": 95.0,
                    "end_time": 120.0,
                    "participants": ["未知说话人 A", "未知说话人 B"],
                    "topic": "战术路线讨论",
                    "tone": "sincere",
                    "summary": "说话人B询问接下来的战术方向，说话人A给出了详细的路线建议。",
                    "evidence_text": "说话人B: 我们接下来去哪？说话人A: 先打野区再推塔。",
                    "evidence_utterance_ids": [],
                    "clip_worthy_score": 0.35,
                },
                {
                    "interaction_type": "hype_moment",
                    "start_time": 180.0,
                    "end_time": 195.0,
                    "participants": ["未知说话人 A"],
                    "topic": "精彩击杀庆祝",
                    "tone": "excited",
                    "summary": "说话人A完成一次精彩操作后情绪高涨，大声庆祝。",
                    "evidence_text": "说话人A: 啊！我太强了！这波操作绝了！",
                    "evidence_utterance_ids": [],
                    "clip_worthy_score": 0.91,
                },
            ]
        }

    def generate_titles(self, payload: dict) -> dict:
        return {"titles": ["精彩排位赛直播片段"]}

    def update_speaker_profile(self, payload: dict) -> dict:
        return {
            "bio": "这位说话人是直播中的常客，经常与主播展开轻松愉快的互动，偶尔参与战术讨论。",
            "communication_style": "语气活泼，反应迅速，喜欢用调侃方式回应队友的失误。",
            "common_topics": ["游戏战术", "搞笑时刻", "队友互动"],
            "notable_traits": "经常发出标志性的爆笑反应，善于活跃气氛。",
        }

    def suggest_speaker_match(self, payload: dict) -> dict:
        a = payload.get("speaker_a", {})
        b = payload.get("speaker_b", {})
        topics_a = set(a.get("common_topics", []))
        topics_b = set(b.get("common_topics", []))
        overlap = topics_a & topics_b
        if len(overlap) >= 2:
            shared = "、".join(list(overlap)[:2])
            return {
                "is_match": True,
                "confidence": 0.72,
                "reason": f"两位说话人都涉及相似话题：{shared}，且沟通风格接近。",
            }
        return {
            "is_match": False,
            "confidence": 0.28,
            "reason": "说话人档案相似度不足，暂不建议合并。",
        }
