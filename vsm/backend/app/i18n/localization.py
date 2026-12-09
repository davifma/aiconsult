from datetime import datetime
from zoneinfo import ZoneInfo


PT_BR = "pt-BR"


def format_datetime_pt_br(value: datetime) -> str:
    localized = value
    if value.tzinfo is None:
        localized = value.replace(tzinfo=ZoneInfo("America/Sao_Paulo"))
    return localized.astimezone(ZoneInfo("America/Sao_Paulo")).isoformat()
