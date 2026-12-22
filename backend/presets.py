from __future__ import annotations

from backend.models import DocumentItem, FieldDef, Snippet, Space, StatusLabels

DEFAULT_SPACES: list[Space] = [
    Space(
        id="claims",
        name_ru="Претензии и логистика",
        name_en="Logistics & Claims",
        icon="📦",
        fields=[
            FieldDef(key="topic", label_ru="Тема", label_en="Topic", type="text"),
            FieldDef(key="client", label_ru="Заявитель", label_en="Client", type="text"),
            FieldDef(key="respondent", label_ru="Ответчик", label_en="Respondent", type="text"),
            FieldDef(key="contract", label_ru="Номер контракта", label_en="Contract #", type="code"),
            FieldDef(key="dt", label_ru="Номер ДТ", label_en="Declaration #", type="code"),
            FieldDef(key="docs", label_ru="Документы", label_en="Documents", type="tags", template_auto=False),
        ],
        statuses=StatusLabels(
            win_ru="Успех", win_en="Won",
            lose_ru="Неудача", lose_en="Lost",
            wait_ru="В работе", wait_en="Pending",
        ),
    ),
    Space(
        id="sales",
        name_ru="КП и продажи",
        name_en="Sales Proposals",
        icon="💼",
        fields=[
            FieldDef(key="client", label_ru="Клиент", label_en="Client", type="text"),
            FieldDef(key="service", label_ru="Услуга", label_en="Service", type="text"),
            FieldDef(key="amount", label_ru="Сумма", label_en="Amount", type="number"),
            FieldDef(key="proposal_no", label_ru="Номер КП", label_en="Proposal #", type="code"),
            FieldDef(key="tags", label_ru="Теги", label_en="Tags", type="tags", template_auto=False),
        ],
        statuses=StatusLabels(
            win_ru="Подписано", win_en="Accepted",
            lose_ru="Отказ", lose_en="Declined",
            wait_ru="Отправлено", wait_en="Sent",
        ),
    ),
    Space(
        id="hr",
        name_ru="HR и офферы",
        name_en="HR & Offers",
        icon="👥",
        fields=[
            FieldDef(key="candidate", label_ru="Кандидат", label_en="Candidate", type="text"),
            FieldDef(key="role", label_ru="Позиция", label_en="Role", type="text"),
            FieldDef(key="level", label_ru="Грейд", label_en="Level", type="text"),
            FieldDef(key="salary", label_ru="Оклад", label_en="Compensation", type="number"),
            FieldDef(key="tags", label_ru="Формат", label_en="Work mode", type="tags", template_auto=False),
        ],
        statuses=StatusLabels(
            win_ru="Принят", win_en="Accepted",
            lose_ru="Отказ", lose_en="Declined",
            wait_ru="На рассмотрении", wait_en="Pending",
        ),
    ),
]

DEFAULT_DOCUMENTS: list[DocumentItem] = [
    DocumentItem(
        id="c1",
        space_id="claims",
        title="Просрочка доставки контейнера в Новороссийск",
        date="2026-10-14",
        status="win",
        fields={
            "topic": "Просрочка доставки",
            "client": "ООО «Северный Транзит»",
            "respondent": "ООО «ГрузЛайн»",
            "contract": "СТ-2026/118",
            "dt": "10131010/141026/5104218",
            "docs": ["Ведомость", "Экспортная декларация"],
        },
        notes="Сработала ссылка на пункт о штрафе за каждый день просрочки и сверка дат по ведомости.",
        body=(
            "Генеральному директору ООО «ГрузЛайн»\n"
            "от ООО «Северный Транзит»\n\n"
            "ПРЕТЕНЗИЯ\n"
            "о нарушении сроков доставки груза\n\n"
            "Между ООО «Северный Транзит» и ООО «ГрузЛайн» заключён договор № СТ-2026/118 от {Дата договора}. "
            "По декларации № 10131010/141026/5104218 груз должен был быть доставлен не позднее {Срок доставки}.\n\n"
            "Фактически груз доставлен {Фактическая дата}, просрочка составила {Дней просрочки} дн.\n\n"
            "На основании пункта {Пункт договора} договора просим в течение 10 рабочих дней выплатить неустойку "
            "в размере {Сумма неустойки} руб.\n\n"
            "Приложения: копия договора, ведомость, экспортная декларация."
        ),
    ),
    DocumentItem(
        id="c2",
        space_id="claims",
        title="Расхождение цены с прайс-листом при перевозке",
        date="2026-09-02",
        status="win",
        fields={
            "topic": "Завышение стоимости",
            "client": "АО «БалтЭкспедиция»",
            "respondent": "ООО «ТрансМаршрут»",
            "contract": "БЭ-077",
            "dt": "",
            "docs": ["Прайс-лист"],
        },
        notes="Перевозчик вернул разницу после приложенного прайс-листа на дату заявки.",
        body=(
            "В ООО «ТрансМаршрут»\n\n"
            "ПРЕТЕНЗИЯ\n"
            "о завышении стоимости услуг\n\n"
            "По договору № БЭ-077 ООО «ТрансМаршрут» оказало услуги перевозки по заявке от {Дата заявки}. "
            "Согласно прайс-листу стоимость составляет {Цена по прайсу} руб., однако выставлен счёт на {Цена в счёте} руб.\n\n"
            "Просим вернуть разницу {Разница} руб. в течение 10 дней."
        ),
    ),
    DocumentItem(
        id="s1",
        space_id="sales",
        title="КП: Автоматизация документооборота для логистики",
        date="2026-11-18",
        status="win",
        fields={
            "client": "ООО «ТрансЛогистик»",
            "service": "Внедрение DocVault",
            "amount": "240 000 ₽",
            "proposal_no": "КП-2026/42",
            "tags": ["B2B", "Под ключ"],
        },
        notes="Клиенту важно было локальное хранение без облака и обучение команды за 1 день.",
        body=(
            "Коммерческое предложение № КП-2026/42\n"
            "Для: ООО «ТрансЛогистик»\n\n"
            "Предлагаем внедрение локальной системы учёта и шаблонизации документов под ключ.\n\n"
            "Состав работ: настройка пространств, импорт архива ({Количество файлов} файлов), обучение сотрудников.\n"
            "Стоимость: 240 000 ₽. Срок реализации: {Срок внедрения}.\n\n"
            "Предложение действительно до {Действительно до}."
        ),
    ),
    DocumentItem(
        id="h1",
        space_id="hr",
        title="Оффер: Python Backend Engineer (Middle)",
        date="2026-12-01",
        status="wait",
        fields={
            "candidate": "Алексей Смирнов",
            "role": "Python Backend Engineer",
            "level": "Middle",
            "salary": "220 000 ₽",
            "tags": ["Удалёнка", "Полная занятость"],
        },
        notes="Согласован гибкий график и ДМС со второго месяца.",
        body=(
            "Уважаемый Алексей Смирнов!\n\n"
            "Мы рады предложить вам позицию Python Backend Engineer (Middle) в команде разработки.\n\n"
            "Условия: оклад 220 000 ₽ net, формат — удалённо, дата выхода — {Дата выхода}.\n"
            "Испытательный срок: 3 месяца.\n\n"
            "Будем рады получить ваш ответ до {Дедлайн ответа}."
        ),
    ),
]

DEFAULT_SNIPPETS: list[Snippet] = [
    Snippet(
        id="sn1",
        space_id="claims",
        title="Требование неустойки за 10 рабочих дней",
        shortcut="/penalty",
        body="На основании условий договора просим в течение 10 рабочих дней выплатить неустойку и направить платёжное поручение на указанный адрес.",
    ),
    Snippet(
        id="sn2",
        space_id="sales",
        title="Условия оплаты 50/50",
        shortcut="/pay50",
        body="Порядок оплаты: 50% предоплата перед стартом работ, 50% в течение 5 рабочих дней после подписания акта сдачи-приёмки.",
    ),
]
