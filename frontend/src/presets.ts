import type { DocumentItem, SavedView, Snippet, Space } from './types';

export const DEFAULT_SPACES: Space[] = [
  {
    id: 'claims',
    name_ru: 'Претензии и логистика',
    name_en: 'Logistics & Claims',
    icon: 'claims',
    fields: [
      { key: 'topic', label_ru: 'Тема', label_en: 'Topic', type: 'text', filterable: true, template_auto: false },
      { key: 'client', label_ru: 'Заявитель', label_en: 'Client', type: 'text', filterable: true, template_auto: true },
      { key: 'respondent', label_ru: 'Ответчик', label_en: 'Respondent', type: 'text', filterable: true, template_auto: true },
      { key: 'contract', label_ru: 'Номер контракта', label_en: 'Contract #', type: 'code', filterable: false, template_auto: true },
      { key: 'dt', label_ru: 'Номер ДТ', label_en: 'Declaration #', type: 'code', filterable: false, template_auto: true },
      { key: 'docs', label_ru: 'Документы', label_en: 'Documents', type: 'tags', filterable: true, template_auto: false },
    ],
    statuses: {
      win_ru: 'Успех', win_en: 'Won',
      lose_ru: 'Неудача', lose_en: 'Lost',
      wait_ru: 'В работе', wait_en: 'Pending',
    },
  },
  {
    id: 'sales',
    name_ru: 'КП и продажи',
    name_en: 'Sales Proposals',
    icon: 'sales',
    fields: [
      { key: 'client', label_ru: 'Клиент', label_en: 'Client', type: 'text', filterable: true, template_auto: true },
      { key: 'service', label_ru: 'Услуга', label_en: 'Service', type: 'text', filterable: true, template_auto: true },
      { key: 'amount', label_ru: 'Сумма', label_en: 'Amount', type: 'number', filterable: false, template_auto: true },
      { key: 'proposal_no', label_ru: 'Номер КП', label_en: 'Proposal #', type: 'code', filterable: false, template_auto: true },
      { key: 'tags', label_ru: 'Теги', label_en: 'Tags', type: 'tags', filterable: true, template_auto: false },
    ],
    statuses: {
      win_ru: 'Подписано', win_en: 'Accepted',
      lose_ru: 'Отказ', lose_en: 'Declined',
      wait_ru: 'Отправлено', wait_en: 'Sent',
    },
  },
  {
    id: 'hr',
    name_ru: 'HR и офферы',
    name_en: 'HR & Offers',
    icon: 'hr',
    fields: [
      { key: 'candidate', label_ru: 'Кандидат', label_en: 'Candidate', type: 'text', filterable: false, template_auto: true },
      { key: 'role', label_ru: 'Позиция', label_en: 'Role', type: 'text', filterable: true, template_auto: true },
      { key: 'level', label_ru: 'Грейд', label_en: 'Level', type: 'text', filterable: true, template_auto: true },
      { key: 'salary', label_ru: 'Оклад', label_en: 'Compensation', type: 'number', filterable: false, template_auto: true },
      { key: 'tags', label_ru: 'Формат', label_en: 'Work mode', type: 'tags', filterable: true, template_auto: false },
    ],
    statuses: {
      win_ru: 'Принят', win_en: 'Accepted',
      lose_ru: 'Отказ', lose_en: 'Declined',
      wait_ru: 'На рассмотрении', wait_en: 'Pending',
    },
  },
];

export const DEFAULT_DOCUMENTS: DocumentItem[] = [
  {
    id: 'c1',
    space_id: 'claims',
    title: 'Просрочка доставки контейнера в Новороссийск',
    date: '2026-10-14',
    status: 'win',
    fields: {
      topic: 'Просрочка доставки',
      client: 'ООО «Северный Транзит»',
      respondent: 'ООО «ГрузЛайн»',
      contract: 'СТ-2026/118',
      dt: '10131010/141026/5104218',
      docs: ['Ведомость', 'Экспортная декларация'],
    },
    notes: 'Сработала ссылка на пункт о штрафе за каждый день просрочки и сверка дат по ведомости.',
    body:
      'Генеральному директору ООО «ГрузЛайн»\nот ООО «Северный Транзит»\n\nПРЕТЕНЗИЯ\nо нарушении сроков доставки груза\n\n' +
      'Между ООО «Северный Транзит» и ООО «ГрузЛайн» заключён договор № СТ-2026/118 от {Дата договора}. ' +
      'По декларации № 10131010/141026/5104218 груз должен был быть доставлен не позднее {Срок доставки}.\n\n' +
      'Фактически груз доставлен {Фактическая дата}, просрочка составила {Дней просрочки} дн.\n\n' +
      '[?Требование о неустойке: На основании пункта {Пункт договора} договора просим в течение 10 рабочих дней выплатить неустойку в размере {Сумма неустойки} руб.\n\n]' +
      '[?Предупреждение об обращении в суд: В случае отказа или отсутствия ответа в установленный срок мы будем вынуждены обратиться в Арбитражный суд с отнесением судебных расходов на вашу сторону.\n\n]' +
      'Приложения: копия договора, ведомость, экспортная декларация.',
  },
  {
    id: 'c2',
    space_id: 'claims',
    title: 'Расхождение цены с прайс-листом при перевозке',
    date: '2026-09-02',
    status: 'win',
    fields: {
      topic: 'Завышение стоимости',
      client: 'АО «БалтЭкспедиция»',
      respondent: 'ООО «ТрансМаршрут»',
      contract: 'БЭ-077',
      dt: '',
      docs: ['Прайс-лист'],
    },
    notes: 'Перевозчик вернул разницу после приложенного прайс-листа на дату заявки.',
    body:
      'В ООО «ТрансМаршрут»\n\nПРЕТЕНЗИЯ\nо завышении стоимости услуг\n\n' +
      'По договору № БЭ-077 ООО «ТрансМаршрут» оказало услуги перевозки по заявке от {Дата заявки}. ' +
      'Согласно прайс-листу стоимость составляет {Цена по прайсу} руб., однако выставлен счёт на {Цена в счёте} руб.\n\n' +
      'Просим вернуть разницу {Разница} руб. в течение 10 дней.',
  },
  {
    id: 's1',
    space_id: 'sales',
    title: 'КП: Автоматизация документооборота для логистики',
    date: '2026-11-18',
    status: 'win',
    fields: {
      client: 'ООО «ТрансЛогистик»',
      service: 'Внедрение DocVault',
      amount: '240 000 ₽',
      proposal_no: 'КП-2026/42',
      tags: ['B2B', 'Под ключ'],
    },
    notes: 'Клиенту важно было локальное хранение без облака и обучение команды за 1 день.',
    body:
      'Коммерческое предложение № КП-2026/42\nДля: ООО «ТрансЛогистик»\n\n' +
      'Предлагаем внедрение локальной системы учёта и шаблонизации документов под ключ.\n\n' +
      'Состав работ: настройка пространств, импорт архива ({Количество файлов} файлов), обучение сотрудников.\n' +
      '[?Обучение команды (1 день): В стоимость включён очный воркшоп для 10 сотрудников и краткая памятка по работе с базой.\n]' +
      '[?Приоритетная поддержка 3 мес.: Первые 3 месяца действует выделенный канал поддержки с реакцией до 2 часов.\n]' +
      '\nСтоимость: 240 000 ₽. Срок реализации: {Срок внедрения}.\n\n' +
      'Предложение действительно до {Действительно до}.',
  },
  {
    id: 'h1',
    space_id: 'hr',
    title: 'Оффер: Python Backend Engineer (Middle)',
    date: '2026-12-01',
    status: 'wait',
    fields: {
      candidate: 'Алексей Смирнов',
      role: 'Python Backend Engineer',
      level: 'Middle',
      salary: '220 000 ₽',
      tags: ['Удалёнка', 'Полная занятость'],
    },
    notes: 'Согласован гибкий график и ДМС со второго месяца.',
    body:
      'Уважаемый Алексей Смирнов!\n\n' +
      'Мы рады предложить вам позицию Python Backend Engineer (Middle) в команде разработки.\n\n' +
      'Условия: оклад 220 000 ₽ net, формат — удалённо, дата выхода — {Дата выхода}.\n' +
      'Испытательный срок: 3 месяца.\n' +
      '[?ДМС и техника: После 1 месяца подключаем расширенный ДМС со стоматологией и предоставляем рабочий MacBook.\n]' +
      '[?Релокационный бонус: Компенсируем переезд и первый месяц аренды жилья при желании работать из офиса.\n]' +
      '\nБудем рады получить ваш ответ до {Дедлайн ответа}.',
  },
];

export const DEFAULT_VIEWS: SavedView[] = [
  {
    id: 'v-won-claims',
    space_id: 'claims',
    name: 'Выигранные претензии',
    filters: { q: '', num: '', status: 'win', fieldValues: {}, tags: [], from: '', to: '' },
  },
];

export const DEFAULT_SNIPPETS: Snippet[] = [
  {
    id: 'sn-penalty',
    space_id: 'claims',
    title: 'Ссылка на ст. 309–310 ГК РФ',
    shortcut: '/гк309',
    body: 'В соответствии со ст. 309 и ст. 310 ГК РФ обязательства должны исполняться надлежащим образом в соответствии с условиями обязательства и требованиями закона; односторонний отказ от исполнения обязательства не допускается.',
  },
  {
    id: 'sn-bank',
    space_id: 'claims',
    title: 'Банковские реквизиты для возврата',
    shortcut: '/реквизиты',
    body: 'Реквизиты для перечисления денежных средств: р/с 40702810000000000000, БИК 044525225, к/с 30101810400000000225.',
  },
  {
    id: 'sn-nda',
    space_id: 'sales',
    title: 'Пункт о конфиденциальности (NDA)',
    shortcut: '/nda',
    body: 'Все данные и документы хранятся исключительно на локальных устройствах заказчика без передачи на внешние серверы.',
  },
  {
    id: 'sn-dms',
    space_id: 'hr',
    title: 'Блок про ДМС и оборудование',
    shortcut: '/дмс',
    body: 'С первого дня работы предоставляем корпоративный ноутбук, со второго месяца — полис ДМС со стоматологией и телемедициной.',
  },
];
