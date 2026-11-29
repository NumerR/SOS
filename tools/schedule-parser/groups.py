"""Каталог групп АПЭКС-ВУЗа: обход дерева «институт -> направление -> группа».

Вынесено из api_client.py в отдельный файл без сторонних зависимостей. Причина
одна: api_client импортирует requests, а режим `fetch.py --groups --from-file`
обязан работать без сети и без установленной библиотеки — ровно как разбор
расписания за месяц. Иначе проверка каталога с диска зависела бы от pip.

Правила обхода перенесены из исходного get_groups() без изменений по смыслу;
дополнены только проверки формы (см. комментарий в обходе).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class GroupInfo:
    id: str
    name: str
    department: str = ""
    course: str = ""
    # Эти поля участвуют только в выборе «живой» строки среди одноимённых;
    # в JSON для Go-моста они не попадают (см. emit_groups в fetch.py).
    name_public: str = ""
    students: int | None = None


def expected_course(name: str) -> int | None:
    """Курс, зашитый в имя группы.

    Хвост имени — либо «-1», либо «-11», «-22/1» и т.п. Первая цифра хвоста
    и есть курс: «Б-ИСиТ-11» = 1 курс, 1 подгруппа. Хвост «/1» — номер
    подгруппы, к курсу отношения не имеет и отбрасывается.
    """
    tail = str(name or "").strip().split("/")[0]
    dash = tail.rfind("-")
    digits = tail[dash + 1:] if dash >= 0 else tail
    if not digits or not digits.isdigit():
        return None
    return int(digits[0])


def listed_course(course: str) -> int | None:
    """Число из подписи узла «1 курс» / «5 курс»."""
    text = str(course or "").strip()
    digits = ""
    for char in text:
        if not char.isdigit():
            break
        digits += char
    return int(digits) if digits else None


def _rank(group: GroupInfo) -> tuple[int, int, bool, bool, int]:
    """Насколько строка похожа на настоящую группу (больше — лучше).

    1. Курс дерева совпадает с курсом из имени — главный признак: источник
       держит одно и то же имя в нескольких курсах как старые копии группы.
    2. Если совпадения нет, берём ближайший курс: «Б-ПРИЯ-12» записан в
       2 и 5 курсах, а по имени он первый — живая копия всё равно вторая.
    3. public-имя и число студентов добирают редкие случаи, когда курс
       совпадает у двух строк (например, пустая карточка в 5 курсе рядом
       с настоящей).
    """
    expected = expected_course(group.name)
    actual = listed_course(group.course)
    if expected is None or actual is None:
        match, distance = 0, -99
    else:
        match = int(actual == expected)
        distance = -abs(actual - expected)
    return (match, distance, bool(group.name_public),
            group.students is not None, group.students or 0)


def dedupe_groups(rows: list[GroupInfo]) -> list[GroupInfo]:
    """Оставляет по одной строке на (институт, имя) группы.

    Порядок вывода — порядок источника среди оставленных строк: на странице
    список читается как есть, и перестановка для админа выглядела бы как
    «каталог переехал».
    """
    best: dict[tuple[str, str], int] = {}
    for index, group in enumerate(rows):
        key = (group.department, group.name)
        current = best.get(key)
        if current is None:
            best[key] = index
            continue
        rank, current_rank = _rank(group), _rank(rows[current])
        if rank > current_rank or (rank == current_rank and group.id < rows[current].id):
            best[key] = index

    kept = set(best.values())
    return [group for index, group in enumerate(rows) if index in kept]


def groups_from_data(data: dict[str, Any]) -> list[GroupInfo]:
    """Обход дерева групп из поля "data" ответа источника.

    Пустой уровень источник отдаёт списком [], а не словарем {}: на живом
    ответе 24.10.2026 так выглядели 14 узлов из 659. Отсюда `or {}` и проверка
    isinstance на каждом спуске — без них один пустой отдел обнулил бы весь
    каталог, а Go-сторона на том же месте падала с ошибкой «неизвестный формат».

    Порядок — тот же, что у источника: словарь JSON сохраняет порядок ключей. На
    страницу это не влияет: чтение каталога идёт со своим ORDER BY.
    """
    result: list[GroupInfo] = []
    groups = data.get("groups") or {}
    if not isinstance(groups, dict):
        return result

    for department in groups.values():
        if not isinstance(department, dict):
            continue
        department_name = str(department.get("name", ""))
        courses = department.get("items") or {}
        if not isinstance(courses, dict):
            continue

        for course in courses.values():
            if not isinstance(course, dict):
                continue
            course_name = str(course.get("name", ""))
            leaves = course.get("items") or {}
            if not isinstance(leaves, dict):
                continue

            for group in leaves.values():
                if not isinstance(group, dict):
                    continue
                gid = group.get("id")
                name = group.get("name")
                if gid is not None and name:
                    students = group.get("student_count")
                    try:
                        students = int(students) if students is not None else None
                    except (TypeError, ValueError):
                        students = None
                    result.append(GroupInfo(
                        str(gid), str(name), department_name, course_name,
                        str(group.get("name_public") or ""), students,
                    ))
    return dedupe_groups(result)
