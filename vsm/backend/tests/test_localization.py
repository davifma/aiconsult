from datetime import datetime, timezone

from app.i18n.localization import format_datetime_pt_br


def test_format_datetime_uses_sao_paulo_timezone() -> None:
    value = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    formatted = format_datetime_pt_br(value)
    assert "-03:00" in formatted
