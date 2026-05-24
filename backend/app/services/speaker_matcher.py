import re
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.speaker import Speaker, SpeakerAppearance
from ..models.transcript import Utterance


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _label_to_display_name(label: str) -> str:
    """
    Convert diarization label to a readable default name.
    'Speaker_00' -> '未知说话人 A', 'Speaker_01' -> '未知说话人 B', etc.
    """
    match = re.search(r"\d+", label)
    if match:
        idx = int(match.group())
        suffix = chr(ord("A") + idx) if idx < 26 else str(idx)
        return f"未知说话人 {suffix}"
    return f"未知说话人 ({label})"


def match_speakers(db: Session, media: MediaFile) -> None:
    """
    For each unique local_speaker_label in this media file's utterances,
    create a new global Speaker record and a SpeakerAppearance linking them.
    Then link each utterance to its speaker_id.

    Phase 2 creates one Speaker per (media_id, label) combination.
    Cross-file matching via embeddings is deferred to a later phase.
    User-named speakers (user_named=1) are never renamed.
    """
    utterances = (
        db.query(Utterance)
        .filter_by(media_id=media.media_id)
        .order_by(Utterance.start_time)
        .all()
    )

    # Group utterances by local speaker label
    label_utterances: dict[str, list[Utterance]] = {}
    for utt in utterances:
        label = utt.local_speaker_label or "Speaker_00"
        label_utterances.setdefault(label, []).append(utt)

    label_to_speaker_id: dict[str, str] = {}

    for label in sorted(label_utterances.keys()):
        utts = label_utterances[label]

        speaking_time = sum(
            (u.end_time or 0.0) - (u.start_time or 0.0)
            for u in utts
        )
        start_times = [u.start_time for u in utts if u.start_time is not None]
        end_times = [u.end_time for u in utts if u.end_time is not None]
        seg_start = min(start_times) if start_times else None
        seg_end = max(end_times) if end_times else None

        speaker = Speaker(
            speaker_id=str(uuid.uuid4()),
            project_id=media.project_id,
            display_name=_label_to_display_name(label),
            role="unknown",
            voice_cluster_id=label,
            first_seen_media_id=media.media_id,
            last_seen_media_id=media.media_id,
            appearance_count=1,
            total_speaking_time=round(speaking_time, 3),
            is_host=0,
            user_named=0,
            confirmed_by_user=0,
            created_at=_now(),
            updated_at=_now(),
        )
        db.add(speaker)

        appearance = SpeakerAppearance(
            appearance_id=str(uuid.uuid4()),
            speaker_id=speaker.speaker_id,
            media_id=media.media_id,
            local_speaker_label=label,
            start_time=seg_start,
            end_time=seg_end,
            speaking_time=round(speaking_time, 3),
            match_confidence=1.0,
            match_method="label_new",
            confirmed_by_user=0,
            created_at=_now(),
        )
        db.add(appearance)

        label_to_speaker_id[label] = speaker.speaker_id

    # Link utterances to their global speaker_id
    for utt in utterances:
        label = utt.local_speaker_label or "Speaker_00"
        utt.speaker_id = label_to_speaker_id.get(label)

    db.commit()
