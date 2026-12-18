import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BookRegular,
  BookOpenRegular,
  BookQuestionMarkRegular,
  BoxRegular,
  CheckmarkCircleRegular,
  CodeRegular,
  CubeRegular,
  DocumentRegular,
  ImageRegular,
  InfoRegular,
  LightbulbRegular,
  LinkRegular,
  RocketRegular,
  SearchRegular,
  SettingsRegular,
  SparkleRegular,
  TableRegular,
  WarningRegular
} from '@fluentui/react-icons';

const icons = {
  BookRegular,
  BookOpenRegular,
  BookQuestionMarkRegular,
  BoxRegular,
  CheckmarkCircleRegular,
  CodeRegular,
  CubeRegular,
  DocumentRegular,
  ImageRegular,
  InfoRegular,
  LightbulbRegular,
  LinkRegular,
  RocketRegular,
  SearchRegular,
  SettingsRegular,
  SparkleRegular,
  TableRegular,
  WarningRegular
};

export type DocsIconName = keyof typeof icons;

export function renderFluentIcon(name: string, className = 'dm-icon'): string {
  const Icon = icons[name as DocsIconName];
  if (!Icon) return '';
  return renderToStaticMarkup(React.createElement(Icon, {
    className,
    'aria-hidden': true,
    focusable: false
  }));
}

export function iconFromInfo(info: string): string {
  return info.match(/(?:^|\s)icon=["']?([A-Za-z][A-Za-z0-9]*)["']?/)?.[1] || '';
}
