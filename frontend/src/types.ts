export type Lang = 'ru' | 'en';
export type StatusCode = 'win' | 'lose' | 'wait';
export type FieldType = 'text' | 'date' | 'number' | 'tags' | 'code';

export interface FieldDef {
  key: string;
  label_ru: string;
  label_en: string;
  type: FieldType;
  filterable?: boolean;
  template_auto?: boolean;
}

export interface StatusLabels {
  win_ru: string;
  win_en: string;
  lose_ru: string;
  lose_en: string;
  wait_ru: string;
  wait_en: string;
}

export interface Space {
  id: string;
  name_ru: string;
  name_en: string;
  icon: string;
  fields: FieldDef[];
  statuses: StatusLabels;
}

export interface DocumentItem {
  id: string;
  space_id: string;
  title: string;
  date: string;
  status: StatusCode;
  fields: Record<string, string | string[]>;
  notes: string;
  body: string;
  updated_at?: string;
}

export interface SavedView {
  id: string;
  space_id: string;
  name: string;
  filters: FilterState;
}

export interface Snippet {
  id: string;
  space_id: string;
  title: string;
  shortcut: string;
  body: string;
}

export interface Attachment {
  id: string;
  doc_id: string;
  name: string;
  mime: string;
  size: number;
  created_at: string;
  data_url?: string;
}

export interface HistoryEntry {
  hid: number;
  saved_at: string;
  action: string;
  version: DocumentItem;
}

export interface FilterState {
  q: string;
  num: string;
  status: '' | StatusCode;
  fieldValues: Record<string, string>;
  tags: string[];
  from: string;
  to: string;
}
