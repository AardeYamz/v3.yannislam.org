// Shape of src/assets/config.json. Kept in one file, next to the service
// that's the only thing allowed to import the JSON directly (see
// site-config.service.ts / CLAUDE.md's "Reading Config" section).
//
// config.json has no schema validation, and it shows: several fields are
// inconsistently present or inconsistently shaped across otherwise-similar
// entries (see the `link` field below in particular). These interfaces
// describe the data as it actually is, not as it "should" be — a field is
// only marked required if every entry in the current data really has it.

export interface MenuItem {
  navID?: number;
  // Every entry in the *rendered* nav (SiteConfigService.menu, which
  // filters out `hidden` entries) has one -- but the raw AardeYamz entry in
  // config.json's siteMenu doesn't, so it stays optional here to describe
  // data.siteMenu accurately too.
  navNumber?: string;
  navTitle: string;
  navContent: string;
  scrollSection: string;
  siteLocation: string;
  // AardeYamz is an easter-egg route: still reachable directly, filtered
  // out of the rendered nav by SiteConfigService.menu. See its comment.
  hidden?: boolean;
}

export interface Logo {
  src: string;
  alt: string;
  // The file's own size in pixels, so the page can reserve the image's space
  // before it loads. Missing only where there is no file (`data:,`).
  width?: number;
  height?: number;
}

export interface Contact {
  icon: string;
  name: string;
  url: string;
  handle?: string;
}

export interface AardeYamzCard {
  title: string;
  language: string;
  pronounciation: string;
  content: string[];
}

// Every entry that can carry a `logoKey` (work/education/volunteering) gets
// `imgs`/`image_alt` populated at runtime by SiteConfigService.resolveLogoKeys
// — they don't exist in config.json itself, so they're optional here and
// only guaranteed present after that resolution step has run.
export interface Experience {
  logoKey?: string;
  imgs?: string[];
  image_alt?: string;
  image_width?: number;
  image_height?: number;
  // Inconsistent in the source data itself: most entries store a single
  // external link as a one-element array, several store a bare string.
  // Typed as the union it actually is rather than "fixed" here — normalizing
  // config.json's content is a content edit, not this refactor's job.
  link?: string | string[];
  demoLink?: string;
  organization: string;
  title: string;
  subTitle?: string;
  timeframe: string;
  tab?: string;
  about?: string;
  description: string[];
  skills?: string[];
}

// WorkHistoryComponent is reused for both Experience entries (work/
// volunteering) and Project entries (college projects) -- see its own doc
// comment and home.component.html / projects.component.html. This is the
// shape it actually reads across both: the three fields every entry of
// either kind truly has, plus every field only one of them has, as
// optional. Both Experience and Project below already satisfy this
// structurally (TypeScript doesn't need an explicit `extends`).
export interface WorkHistoryEntry {
  title: string;
  timeframe: string;
  description: string[];
  imgs?: string[];
  image_alt?: string;
  image_width?: number;
  image_height?: number;
  organization?: string;
  subTitle?: string;
  about?: string;
  skills?: string[];
  link?: string | string[];
  demoLink?: string;
}

export interface ExperienceSection {
  sectionId: string;
  navNumber: string;
  headingText: string;
  list: Experience[];
}

export interface Experiences {
  work: ExperienceSection;
  education: Experience[];
  volunteering: ExperienceSection;
  skills: string[];
}

export interface AboutConfig {
  first: string;
  last: string;
  email: string;
  contact: Contact[];
  aardeyamz: AardeYamzCard[];
  experiences: Experiences;
}

export interface Banner {
  greeting: string;
  name: string;
  blurb: string[];
  typeSection: string[];
}

export interface FooterLink {
  url: string;
  text: string;
}

export interface DesignCredit {
  name: string;
  url: string;
  separator: string;
}

export interface FooterConfig {
  repo: FooterLink;
  builtWith: FooterLink & { linkText: string };
  designCredits: DesignCredit[];
}

export interface Project {
  imgs: string[];
  image_width: number;
  image_height: number;
  title: string;
  timeframe: string;
  description: string[];
  link?: string;
}

export interface ProjectSection {
  sectionId: string;
  navNumber: string;
  headingText: string;
  list: Project[];
}

// An external link card: an active public project, or an earlier version of
// this site. `icon` is a key in icons/icon-registry.ts.
export interface ProjectLink {
  title: string;
  description: string;
  link: string;
  icon: string;
  // Screenshot of the destination, shown in the hover preview.
  image: string;
  // The running site, as a second link in the card's top right corner; `link` is the source.
  // `label` is shown as is, so a non-ASCII domain reads as typed, not as punycode.
  live?: { url: string; label: string };
}

export interface ProjectLinkSection {
  sectionId: string;
  navNumber: string;
  headingText: string;
  list: ProjectLink[];
}

export interface ProjectsConfig {
  sectionId: string;
  navNumber: string;
  headingText: string;
  active: ProjectLinkSection;
  college: ProjectSection;
  highschool: ProjectSection;
  previousVersions: ProjectLinkSection;
}

export interface UiStrings {
  meta: { title: string; description: string };
  header: {
    homeAriaLabel: string;
    logoAlt: string;
    primaryNavLabel: string;
    mobileNavLabel: string;
    themeToggleTitle: string;
    // "{mode}" is replaced with the matching themeModes entry.
    themeToggleAriaLabel: string;
    themeModes: Record<'default' | 'light' | 'dark', string>;
    openMenu: string;
    closeMenu: string;
    // Label of the single flag button that opens the language menu.
    languagePickerLabel: string;
  };
  banner: { emailButton: string; resumeButton: string };
  about: {
    title: string;
    // HTML, rendered with [innerHTML] (same as banner.blurb).
    paragraphs: string[];
    imageAlt: string;
  };
  education: { title: string };
  // "{heading}", "{title}" and "{handle}" are placeholders filled in by the template.
  projects: { viewButton: string; backToProjects: string };
  namecard: { title: string };
  workhistory: { viewProject: string; viewDemo: string };
  contact: {
    preTitle: string;
    title: string;
    paragraph: string;
    button: string;
  };
  footer: { designedBy: string; emailAriaLabel: string; disclaimer: string };
}

export interface SiteConfig {
  ui: UiStrings;
  siteMenu: MenuItem[];
  logos: Record<string, Logo>;
  // Shared "about" blurb per logoKey, for entries that don't set their own.
  logoAbout?: Record<string, string>;
  about: AboutConfig;
  banner: Banner;
  footer: FooterConfig;
  siteTitle: string;
  manifestName: string;
  manifestShortName: string;
  manifestStartUrl: string;
  manifestBackgroundColor: string;
  manifestThemeColor: string;
  manifestDisplay: string;
  manifestIcon: string;
  heading: string;
  subHeading: string;
  projects: ProjectsConfig;
}
