/**
 * Projects page behaviour.
 * - The loupe follows the pointer and keyboard focus through the index; clicking it opens the
 *   project it shows.
 * - Opening a project morphs the loupe into the sheet (and the row's or tile's title into the
 *   sheet's heading) while the page behind defocuses. Back, Escape, the close button and the
 *   scrim all close it; focus returns to where it came from.
 * - Selecting an area focuses on it: its rows travel into a grid of tiles, staggered, while the
 *   other areas step aside. "All areas", Escape or Back returns.
 * - Addresses: ?area=<key> and #<project>. Actions run one at a time; a new one first skips
 *   any transition still animating, and clicks made mid-animation still land (vt-input.ts).
 */
import { returnFocus, usingKeyboard } from './focus';
import { setPathState } from './path';
import { deliverClicksDuring } from './vt-input';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const canTransition = () => typeof document.startViewTransition === 'function' && !reduced();

interface State {
  area: string | null;
  project: string | null;
}

export function initProjects() {
  const page = document.querySelector<HTMLElement>('[data-projects]');
  if (!page) return;
  const rows = [...document.querySelectorAll<HTMLAnchorElement>('.row[data-project]')];
  const previews = new Map([...document.querySelectorAll<HTMLElement>('[data-preview]')].map((el) => [el.dataset.preview!, el]));
  const sheets = new Map([...document.querySelectorAll<HTMLElement>('[data-sheet]')].map((el) => [el.dataset.sheet!, el]));
  const areaButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-area]')];
  const areaViews = new Map([...document.querySelectorAll<HTMLElement>('[data-area-view]')].map((el) => [el.dataset.areaView!, el]));
  const loupe = document.querySelector<HTMLElement>('[data-loupe]');
  const baseTitle = document.title;

  let current: string | null = null; // the open project
  let area: string | null = null; // the focused area
  let shown: string | null = rows[0]?.dataset.project ?? null;
  let active: ViewTransition | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = (task: () => Promise<void>) => {
    active?.skipTransition();
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  };
  deliverClicksDuring(() => active);

  const address = (s: State) => `${location.pathname}${s.area ? `?area=${encodeURIComponent(s.area)}` : ''}${s.project ? `#${s.project}` : ''}`;
  const remember = (mode: 'push' | 'replace', s: State) => history[mode === 'push' ? 'pushState' : 'replaceState']({ ...history.state, ...s }, '', address(s));
  const updatePath = () => setPathState([area, current].filter((x): x is string => !!x));

  /* ── The loupe ── */
  const preview = (id: string | undefined) => {
    if (!id || id === shown || !previews.has(id)) return;
    previews.get(shown ?? '')?.setAttribute('hidden', '');
    previews.get(id)!.removeAttribute('hidden');
    for (const r of rows) r.toggleAttribute('data-active', r.dataset.project === id);
    shown = id;
  };
  for (const row of rows) {
    row.addEventListener('pointerenter', () => preview(row.dataset.project));
    row.addEventListener('focus', () => preview(row.dataset.project));
  }
  // The loupe opens the project it shows: the sheet grows out of the loupe, and its title is
  // the one that travels.
  loupe?.addEventListener('click', () => {
    if (!shown) return;
    const preview = previews.get(shown);
    open(shown, { from: { surface: loupe, title: preview?.querySelector<HTMLElement>('.p-title') ?? null } });
  });

  /* ── Elements that travel ── */
  const viewOf = (key: string) => areaViews.get(key);
  const titleOf = (id: string) => sheets.get(id)?.querySelector<HTMLElement>('.sheet-title') ?? null;
  const rowOf = (id: string) => rows.find((r) => r.dataset.project === id);
  /** Where a project's title lives on the page right now: its tile when an area is focused. */
  const sourceTitle = (id: string) =>
    area ? (viewOf(area)?.querySelector<HTMLElement>(`[data-tile="${id}"] [data-tile-title]`) ?? null) : (rowOf(id)?.querySelector<HTMLElement>('.t') ?? null);
  const sourceLink = (id: string) => (area ? viewOf(area)?.querySelector<HTMLElement>(`[data-tile="${id}"]`) : rowOf(id));

  /* ── Sheets: the sheet grows out of what was clicked ── */
  const SOFT_SPRING =
    'linear(0, 0.006, 0.025 1.6%, 0.2 6.4%, 0.56 13.6%, 0.8 19.4%, 0.93 25%, 1.004 31%, 1.026 37%, 1.022 44%, 1.007 55%, 0.999 70%, 1)';
  const running = new Set<Animation>();
  const track = (a: Animation) => {
    running.add(a);
    a.finished.catch(() => {}).finally(() => running.delete(a));
    return a;
  };
  // A new action never waits for an old animation: whatever is still moving jumps to its end.
  const settleAll = () => {
    for (const a of [...running]) a.finish();
  };

  interface Source {
    surface: HTMLElement | null;
    title: HTMLElement | null;
  }
  const sourceOf = (id: string): Source => ({ surface: sourceLink(id) ?? null, title: sourceTitle(id) });
  const visible = (r: DOMRect) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
  const partsOf = (sheet: HTMLElement) =>
    [...sheet.querySelectorAll<HTMLElement>('.sheet-head, .sheet-summary, .sheet-main > *, .sheet-side > *, .closer')].filter(Boolean);

  /** The surface as a clip of the sheet: from a source rectangle to the whole sheet. */
  const clipFrom = (sheet: DOMRect, r: DOMRect, radius: number) =>
    `inset(${r.top - sheet.top}px ${sheet.right - r.right}px ${sheet.bottom - r.bottom}px ${r.left - sheet.left}px round ${radius}px)`;
  /** Move `el` (by transform) from where `from` is to where it is now. */
  const flight = (el: HTMLElement, from: DOMRect) => {
    const to = el.getBoundingClientRect();
    const s = from.height / (to.height || 1);
    return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`;
  };

  const animateOpen = (id: string, src: Source) => {
    const sheet = sheets.get(id)!;
    const title = titleOf(id)!;
    // The page behind recedes around the middle of the screen.
    page.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
    document.documentElement.classList.add('sheet-open');
    show(id);
    sheet.scrollTop = 0;
    const r0 = src.surface?.getBoundingClientRect();
    if (reduced() || !r0 || !visible(r0)) return Promise.resolve();
    const r1 = sheet.getBoundingClientRect();
    // 1. The surface grows out of the source, like a drop spreading.
    const surface = track(
      sheet.animate([{ clipPath: clipFrom(r1, r0, 12), opacity: 0.6 }, { opacity: 1, offset: 0.35 }, { clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 }], {
        duration: 760,
        easing: SOFT_SPRING,
      }),
    );
    // 2. The title flies from where it was into the heading.
    const t0 = src.title?.getBoundingClientRect();
    if (t0 && visible(t0)) {
      track(
        title.animate([{ transform: flight(title, t0), transformOrigin: '0 0', opacity: 0.85 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], {
          duration: 760,
          easing: SOFT_SPRING,
        }),
      );
    }
    // 3. Everything else develops once the surface has mostly opened.
    partsOf(sheet).forEach((part, i) =>
      track(
        part.animate(
          [
            { opacity: 0, transform: `translateY(${16 * (reduced() ? 0 : 1)}px)`, filter: 'blur(6px)' },
            { opacity: 1, transform: 'none', filter: 'none' },
          ],
          { duration: 560, delay: 200 + i * 55, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
        ),
      ),
    );
    return surface.finished.catch(() => {});
  };

  const animateClose = (id: string, src: Source) => {
    const sheet = sheets.get(id)!;
    const title = titleOf(id)!;
    document.documentElement.classList.remove('sheet-open');
    const r0 = src.surface?.getBoundingClientRect();
    if (reduced() || !r0 || !visible(r0)) {
      show(null);
      return Promise.resolve();
    }
    const r1 = sheet.getBoundingClientRect();
    const ease = 'cubic-bezier(0.65, 0, 0.35, 1)';
    partsOf(sheet).forEach((part) => track(part.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' })));
    const t0 = src.title?.getBoundingClientRect();
    if (t0 && visible(t0)) {
      // It lands as the row's own title: it fades out over the last stretch of the flight.
      track(
        title.animate(
          [
            { transform: 'none', transformOrigin: '0 0', opacity: 1 },
            { opacity: 1, offset: 0.55 },
            { transform: flight(title, t0), transformOrigin: '0 0', opacity: 0 },
          ],
          { duration: 520, easing: ease, fill: 'forwards' },
        ),
      );
    }
    const surface = track(
      sheet.animate([{ clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 }, { clipPath: clipFrom(r1, r0, 12), opacity: 0.4 }], {
        duration: 520,
        easing: ease,
        fill: 'forwards',
      }),
    );
    return surface.finished
      .catch(() => {})
      .then(() => {
        show(null);
        // Clear the held end states so the sheet is whole the next time it opens.
        for (const el of [sheet, title, ...partsOf(sheet)]) for (const a of el.getAnimations()) a.cancel();
      });
  };

  const show = (id: string | null) => {
    for (const [key, sheet] of sheets) sheet.toggleAttribute('data-open', key === id);
    current = id;
    document.title = id ? `${titleOf(id)?.textContent?.trim()} · ${baseTitle}` : baseTitle;
    updatePath();
  };

  // Where the latest request is heading (null: closed). Escape consults it, so a close asked
  // for while an opening is still in flight is not lost.
  let target: string | null = null;

  // Opened with the keyboard? Then focus comes back to the index with its ring (focus.ts).
  let openedWithKeyboard = usingKeyboard();
  const open = (id: string, { push = true, from }: { push?: boolean; from?: Source } = {}) => {
    target = id;
    openedWithKeyboard = usingKeyboard();
    settleAll();
    return exclusive(async () => {
      if (!sheets.has(id) || current === id) return;
      const switching = current !== null;
      if (switching) show(null);
      if (push) remember(switching ? 'replace' : 'push', { area, project: id });
      const opened = animateOpen(id, from ?? sourceOf(id));
      preview(id);
      sheets.get(id)!.focus({ preventScroll: true });
      await opened;
    });
  };

  const close = ({ fromHistory = false } = {}) => {
    target = null;
    settleAll();
    return exclusive(async () => {
      const id = current;
      if (!id) return;
      // An opened project added a history entry: leaving it is "Back" (popstate closes).
      if (!fromHistory && history.state?.project) {
        history.back();
        return;
      }
      if (location.hash) remember('replace', { area, project: null });
      await animateClose(id, sourceOf(id));
      returnFocus(sourceLink(id), openedWithKeyboard);
    });
  };

  /* ── Areas ── */
  let scrollBeforeArea = 0;
  const applyArea = (key: string | null) => {
    area = key;
    if (key) page.dataset.area = key;
    else delete page.dataset.area;
    for (const [k, view] of areaViews) view.hidden = k !== key;
    updatePath();
  };

  const areaTransition = async (update: () => void, key: string, entering: boolean) => {
    if (!canTransition()) {
      update();
      return;
    }
    const view = viewOf(key)!;
    const button = areaButtons.find((b) => b.dataset.area === key)?.querySelector<HTMLElement>('[data-area-name]');
    const heading = view.querySelector<HTMLElement>('[data-area-title]');
    const ids = [...view.querySelectorAll<HTMLElement>('[data-tile]')].map((t) => t.dataset.tile!);
    const tileOf = (id: string) => view.querySelector<HTMLElement>(`[data-tile="${id}"]`);
    const name = (el: HTMLElement | null | undefined, value: string, cls = '') => {
      if (!el) return;
      el.style.viewTransitionName = value;
      el.style.setProperty('view-transition-class', cls);
    };
    const fromEls = entering ? ids.map((id) => rowOf(id)) : ids.map(tileOf);
    const toEls = entering ? ids.map(tileOf) : ids.map((id) => rowOf(id));
    // Stagger: each project sets off a beat after the one before.
    const stagger = document.createElement('style');
    stagger.textContent = ids.map((id, i) => `::view-transition-group(p-${id}){animation-delay:${i * 45}ms}`).join('');
    document.head.append(stagger);
    fromEls.forEach((el, i) => name(el, `p-${ids[i]}`, 'proj'));
    name(entering ? button : heading, 'area-title');
    const root = document.documentElement;
    root.classList.add('vt-area');
    const t = document.startViewTransition(() => {
      fromEls.forEach((el) => name(el, 'none'));
      name(entering ? button : heading, '');
      update();
      toEls.forEach((el, i) => name(el, `p-${ids[i]}`, 'proj'));
      name(entering ? heading : button, 'area-title');
    });
    active = t;
    try {
      await t.finished;
    } catch {
      /* skipped */
    } finally {
      if (active === t) active = null;
      root.classList.remove('vt-area');
      stagger.remove();
      [...fromEls, ...toEls].forEach((el) => name(el, ''));
      name(button, '');
      name(heading, '');
    }
  };

  const focusArea = (key: string | null, { push = true } = {}) =>
    exclusive(async () => {
      if (key === area || (key && !areaViews.has(key))) return;
      const leaving = area;
      const entering = key !== null;
      if (entering) scrollBeforeArea = scrollY;
      await areaTransition(
        () => {
          applyArea(key);
          if (push) remember('push', { area: key, project: null });
          scrollTo({ top: entering ? 0 : scrollBeforeArea, behavior: 'instant' });
        },
        (key ?? leaving)!,
        entering,
      );
      if (entering) viewOf(key!)?.querySelector<HTMLElement>('[data-area-back]')?.focus({ preventScroll: true });
      else areaButtons.find((b) => b.dataset.area === leaving)?.focus({ preventScroll: true });
    });

  for (const button of areaButtons) {
    button.disabled = false;
    button.addEventListener('click', () => focusArea(button.dataset.area ?? null));
  }
  for (const back of document.querySelectorAll<HTMLElement>('[data-area-back]')) {
    back.addEventListener('click', () => {
      if (history.state?.area) history.back();
      else focusArea(null, { push: false }).then(() => remember('replace', { area: null, project: null }));
    });
  }

  /* ── Input ── */
  document.addEventListener('click', (event) => {
    const el = event.target as Element;
    const closer = el.closest('[data-close]');
    if (closer) {
      event.preventDefault();
      close();
      return;
    }
    const link = el.closest<HTMLAnchorElement>('a[data-project]');
    if (!link) return;
    const mouse = event as MouseEvent;
    if (mouse.button !== 0 || mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
    event.preventDefault();
    open(link.dataset.project!);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (current || target) {
      event.preventDefault();
      close();
    } else if (area) {
      event.preventDefault();
      if (history.state?.area) history.back();
      else focusArea(null);
    }
  });

  addEventListener('popstate', (event) => {
    const s = (event.state ?? {}) as Partial<State>;
    const nextArea = s.area && areaViews.has(s.area) ? s.area : null;
    const nextProject = s.project && sheets.has(s.project) ? s.project : null;
    if (!nextProject && current) close({ fromHistory: true });
    if (nextArea !== area) focusArea(nextArea, { push: false });
    if (nextProject && nextProject !== current) open(nextProject, { push: false });
  });

  /* ── Start: honour ?area= and #project ── */
  const params = new URL(location.href).searchParams;
  const initialArea = params.get('area');
  const initialProject = decodeURIComponent(location.hash.slice(1));
  if (initialArea && areaViews.has(initialArea)) applyArea(initialArea);
  remember('replace', { area, project: null });
  if (initialProject && sheets.has(initialProject)) {
    remember('push', { area, project: initialProject });
    target = initialProject;
    show(initialProject);
    preview(initialProject);
    sheets.get(initialProject)!.focus({ preventScroll: true });
  }
}
