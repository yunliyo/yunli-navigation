import fs from 'node:fs';
import YAML from 'yaml';

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  target?: string;
  children?: { label: string; href: string; icon: string; target?: string }[];
}

export interface SearchEngine {
  label: string;
  url: string;
  placeholder: string;
}

export interface HeroTab {
  label: string;
  engines: SearchEngine[];
  active?: number;
}

export interface FriendLink {
  name: string;
  url: string;
  target?: string;
}

export interface SiteConfig {
  target?: string;
  site: {
    name: string;
    description: string;
    author: string;
  };
  nav: NavItem[];
  heroTabs: HeroTab[];
  footerLinks: { label: string; href: string; icon: string; target?: string }[];
  friendLinks: FriendLink[];
}

export interface Section {
  id: string;
  name: string;
  icon: string;
  tags: string[];
}

export interface Group {
  id: string;
  name: string;
  icon: string;
  sections: string[];
}

export interface SiteData {
  groups: Group[];
  sections: Section[];
}

export interface LinkItem {
  title: string;
  desc: string;
  url: string;
  brand?: string;
  text?: string;
  color: string;
  tags: string[];
  target?: string;
}

export type LinkMap = Record<string, LinkItem[]>;

export interface PageDef {
  slug: string;
  title: string;
  description: string;
  icon: string;
  sections: string[];
}

interface PagesData {
  pages: PageDef[];
}

function readData<T>(file: string): T {
  const url = new URL(`../../data/${file}`, import.meta.url);
  return JSON.parse(fs.readFileSync(url, 'utf8')) as T;
}

function readYaml<T>(file: string): T {
  const url = new URL(`../../data/${file}`, import.meta.url);
  return YAML.parse(fs.readFileSync(url, 'utf8')) as T;
}

let configCache: SiteConfig | undefined;
let sitesCache: SiteData | undefined;
let linksCache: LinkMap | undefined;
let pagesCache: PagesData | undefined;

export function getConfig(): SiteConfig {
  configCache ??= readData<SiteConfig>('config.json');
  return configCache;
}

export function getLinkTarget(target?: string): string {
  return target ?? getConfig().target ?? '_self';
}

export function getLinkRel(target?: string): string | undefined {
  return getLinkTarget(target) === '_blank' ? 'noopener noreferrer' : undefined;
}

export function getSites(): SiteData {
  sitesCache ??= readYaml<SiteData>('sites.yaml');
  return sitesCache;
}

const DEFAULT_LINK_TARGET = '_blank';

export function getLinks(): LinkMap {
  if (!linksCache) {
    linksCache = readData<LinkMap>('links.json');
    for (const items of Object.values(linksCache)) {
      for (const item of items) {
        item.target ??= DEFAULT_LINK_TARGET;
      }
    }
  }
  return linksCache;
}

export function getPages(): PageDef[] {
  pagesCache ??= readYaml<PagesData>('pages.yaml');
  return pagesCache.pages;
}

export function getSectionsWithLinks() {
  const { groups, sections } = getSites();
  const links = getLinks();
  const filled = sections
    .map((section) => ({ ...section, items: links[section.id] ?? [] }))
    .filter((section) => section.items.length > 0);

  const grouped = groups
    .map((group) => ({
      ...group,
      items: group.sections
        .map((id) => filled.find((section) => section.id === id))
        .filter((section): section is (typeof filled)[number] => Boolean(section)),
    }))
    .filter((group) => group.items.length > 0);

  return { groups: grouped, sections: filled };
}

export function iconClass(name: string): string {
  return `fa-solid fa-${name}`;
}

export function formatDate(value: Date): string {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}