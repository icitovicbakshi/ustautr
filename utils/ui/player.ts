// Player components shared by the on-page panel and the toolbar popup: avatar, name and details, rating badge, and
// the clickable rows that open a profile. Pure functions of their inputs.

import type { Candidate } from '../matching';
import { profileUrl, siteLabels } from '../sites';
import { el, icon, srOnly, type IconName } from './dom';

/** A circle with the player's initials, tinted consistently per name so a list is easy to scan. */
export function avatar(name: string, size: 'small' | 'regular' = 'regular'): HTMLElement {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = ((words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')).toUpperCase();
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const node = el('span', { className: size === 'small' ? 'avatar small' : 'avatar', ariaHidden: 'true' }, initials || '?');
  node.dataset.tone = String(hash % 6);
  return node;
}

/** A circle with an icon instead of initials, for rows that are actions rather than players. */
export function iconAvatar(name: IconName): HTMLElement {
  return el('span', { className: 'avatar small icon-avatar', ariaHidden: 'true' }, icon(name));
}

/** The site's rating as it shows it, in a small badge. Muted when there's no value to show. */
export function ratingBadge(candidate: Candidate): HTMLElement | string {
  const { rating } = candidate;
  if (!rating) return '';
  return el(
    'span',
    {
      className: rating.muted ? 'rating muted-rating' : 'rating',
      title: rating.note ?? 'Rating as the site shows it to signed-out visitors',
    },
    rating.label,
  );
}

/** Name, details and rating, stacked so nothing needs to be cut off. */
export function playerLines(candidate: Candidate): HTMLElement {
  return el(
    'span',
    { className: 'lines' },
    el('span', { className: 'player-name' }, candidate.player.name),
    candidate.details ? el('span', { className: 'muted' }, candidate.details) : '',
    ratingBadge(candidate),
  );
}

/** Initials, name and details: the "who" of a match. */
export function playerSummary(candidate: Candidate): HTMLElement {
  return el('div', { className: 'player' }, avatar(candidate.player.name), playerLines(candidate));
}

/** Everything about a candidate in one line, for tooltips. */
export function describeCandidate(candidate: Candidate): string {
  return [candidate.player.name, candidate.details, candidate.rating?.label].filter(Boolean).join(' · ');
}

/** A placeholder row while results load. */
export function skeletonRow(size: 'small' | 'regular' = 'regular'): HTMLElement {
  return el(
    'div',
    { className: 'player skeleton', ariaHidden: 'true' },
    el('span', { className: size === 'small' ? 'avatar small' : 'avatar' }),
    el('span', { className: 'lines' }, el('span', { className: 'line wide' }), el('span', { className: 'line' })),
  );
}

interface RowLinkOptions {
  href: string;
  /** Tooltip, without the "(new tab)" note, which is added when it applies. */
  title: string;
  /** Open in a new tab (the default), or in this tab. */
  newTab?: boolean;
  leading: HTMLElement;
  content: HTMLElement;
}

/** A bordered, clickable row (the whole row is the link). The building block of every result list. */
export function rowLink({ href, title, newTab = true, leading, content }: RowLinkOptions): HTMLAnchorElement {
  if (!newTab) return el('a', { className: 'choice', href, title }, leading, content);
  return el(
    'a',
    { className: 'choice', href, target: '_blank', rel: 'noopener', title: `${title} (new tab)` },
    leading,
    content,
    icon('newTab'),
    srOnly(' (opens in a new tab)'),
  );
}

/** One player in a result list: opens their profile on their site. */
export function candidateRow(candidate: Candidate, { newTab = true } = {}): HTMLAnchorElement {
  const { site, id, name } = candidate.player;
  return rowLink({
    href: profileUrl(site, id),
    title: `Open on ${siteLabels[site]}: ${describeCandidate(candidate)}`,
    newTab,
    leading: avatar(name, 'small'),
    content: playerLines(candidate),
  });
}

interface NewTabButtonOptions {
  href: string;
  label: string;
  variant: 'primary' | 'secondary';
  /** A line under the button saying where it goes. */
  caption?: string;
}

/** A full-width, button-styled link that opens a site in a new tab and says so (icon, tooltip, screen-reader text). */
export function newTabButton({ href, label, variant, caption }: NewTabButtonOptions): HTMLElement {
  const link = el(
    'a',
    { className: `btn ${variant} block`, href, target: '_blank', rel: 'noopener', title: `${label} (opens in a new tab)` },
    label,
    icon('newTab'),
    srOnly(' (opens in a new tab)'),
  );
  return caption ? el('div', { className: 'new-tab' }, link, el('p', { className: 'caption' }, caption)) : link;
}
