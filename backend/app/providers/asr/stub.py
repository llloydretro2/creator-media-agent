from .base import ASRProvider


class StubASRProvider(ASRProvider):
    """
    Returns fake utterances for testing the full pipeline without a real ASR model.
    No dependencies, no GPU, instant results.
    """

    def transcribe(self, audio_path: str, language: str | None = None) -> list[dict]:
        return [
            {
                "start": 0.0,
                "end": 4.2,
                "text": "大家好，今天我们来玩一局排位赛。",
                "language": "zh",
                "confidence": 0.95,
            },
            {
                "start": 4.5,
                "end": 9.1,
                "text": "队友你在吗？感觉这局胜率挺高的。",
                "language": "zh",
                "confidence": 0.91,
            },
            {
                "start": 9.3,
                "end": 14.7,
                "text": "在的在的，我这边准备好了，直接开冲。",
                "language": "zh",
                "confidence": 0.93,
            },
            {
                "start": 15.0,
                "end": 20.3,
                "text": "注意小地图，他们中野刚刚消失了。",
                "language": "zh",
                "confidence": 0.88,
            },
            {
                "start": 21.0,
                "end": 26.5,
                "text": "哈哈哈你刚才那个操作太搞笑了吧！",
                "language": "zh",
                "confidence": 0.96,
            },
        ]
