"""Helper compartilhado de paginação opcional retrocompatível (T155 — A1, OpenAPI 0.2.6)."""

from typing import Any, TypeVar

T = TypeVar("T")

DEFAULT_PAGE_SIZE = 20


def paginate_items(
    items: list[T],
    *,
    page: int | None = None,
    page_size: int | None = None,
) -> tuple[list[T], dict[str, Any]]:
    """Aplica paginação em memória após autorização e filtros.

    Quando `page` e `page_size` são omitidos, retorna todos os itens sem metadados
    de paginação para preservar integralmente o contrato legado.
    """
    if page is None and page_size is None:
        return items, {}

    resolved_page = page if page is not None else 1
    resolved_page_size = page_size if page_size is not None else DEFAULT_PAGE_SIZE
    total = len(items)
    start = (resolved_page - 1) * resolved_page_size
    end = start + resolved_page_size
    sliced = items[start:end]
    return sliced, {
        "page": resolved_page,
        "page_size": resolved_page_size,
        "total": total,
        "has_more": end < total,
    }
